import http from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { attachTerminalSession, killAllSessions } from "./src/server/ptyManager.mjs";

/* --------- Server Configuration --------- */

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3344);
const hostname = process.env.HOSTNAME || "localhost";

/* --------- Bootstrap Next.js + PTY WebSocket Server --------- */

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

async function start() {
  await app.prepare();
  const nextUpgradeHandler = app.getUpgradeHandler();
  const wss = new WebSocketServer({ noServer: true });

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
      wss.handleUpgrade(req, socket, head, (ws) => {
        attachTerminalSession(ws, url, port);
      });
      return;
    }

    nextUpgradeHandler(req, socket, head).catch(() => {
      socket.destroy();
    });
  });

  const shutdown = () => {
    killAllSessions();
    for (const client of wss.clients) {
      client.close();
    }
    wss.close();
    server.close(() => {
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
