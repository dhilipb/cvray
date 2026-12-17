import http from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { attachTerminalSession, killAllSessions } from "./src/server/ptyManager.mjs";

/* --------- Server Configuration --------- */

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3344);
const hostname = process.env.HOSTNAME || "localhost";
const MAX_WS_PAYLOAD_BYTES = 1024 * 1024;

function buildAllowedHosts() {
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`]);
  if (hostname && hostname !== "0.0.0.0" && hostname !== "::") {
    hosts.add(`${hostname}:${port}`);
    if (port === 80 || port === 443) hosts.add(hostname);
  }
  return hosts;
}

function isAllowedWsUpgrade(req, allowedHosts) {
  const host = (req.headers.host || "").toLowerCase();
  if (!host || !allowedHosts.has(host)) return false;

  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return allowedHosts.has(parsed.host.toLowerCase());
  } catch {
    return false;
  }
}

/* --------- Bootstrap Next.js + PTY WebSocket Server --------- */

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

async function start() {
  await app.prepare();
  const nextUpgradeHandler = app.getUpgradeHandler();
  const allowedHosts = buildAllowedHosts();
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD_BYTES });

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error("[cvray] Request error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    });
  });

  server.on("upgrade", (req, socket, head) => {
    let url;
    try {
      const host = req.headers.host || `${hostname}:${port}`;
      url = new URL(req.url || "/", `http://${host}`);
    } catch {
      socket.destroy();
      return;
    }

    if (url.pathname === "/ws/terminal") {
      if (!isAllowedWsUpgrade(req, allowedHosts)) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        attachTerminalSession(ws, url, port);
      });
      return;
    }

    nextUpgradeHandler(req, socket, head).catch(() => {
      socket.destroy();
    });
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    killAllSessions();
    for (const client of wss.clients) {
      client.close(1001, "Server shutting down");
    }
    wss.close();
    if (typeof server.closeAllConnections === "function") {
      server.closeAllConnections();
    }
    const forceExit = setTimeout(() => process.exit(0), 2000);
    forceExit.unref();
    server.close(() => {
      clearTimeout(forceExit);
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  server.listen(port, hostname, () => {
    const mode = dev ? "development" : "production";
    console.log("");
    console.log(`  CVRay Server (${mode})`);
    console.log(`  App:       http://${hostname}:${port}`);
    console.log(`  Terminal:  ws://${hostname}:${port}/ws/terminal`);
    console.log("");
  });
}

start().catch((err) => {
  console.error("[cvray] Failed to start server:", err);
  process.exit(1);
});
