import { spawn } from "node:child_process";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";
import { buildExtendedPath, clampInt, resolveAgentCommand, VALID_AGENTS } from "./ptyResolve.mjs";

function safeSend(ws, payload) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

/* --------- Persistent Sessions (survive page refresh) --------- */

const MAX_REPLAY_CHARS = 200_000;
const sessions = new Map(); // agent -> session

function killBridge(bridge) {
  try {
    if (bridge.stdin && !bridge.stdin.destroyed) bridge.stdin.end();
  } catch {
    // Ignore closed stdin
  }
  if (bridge.exitCode === null && !bridge.killed) {
    bridge.kill("SIGTERM");
    setTimeout(() => {
      if (bridge.exitCode === null && !bridge.killed) bridge.kill("SIGKILL");
    }, 1500).unref();
  }
}

function createSession(agent, cols, rows, port) {
  const cwd = process.cwd();
  const extendedPath = buildExtendedPath(cwd);
  const resolved = resolveAgentCommand(agent, extendedPath);
  const bridge = spawn(
    "python3",
    [path.join(cwd, "scripts", "pty-bridge.py"), resolved.command, ...resolved.args],
    {
      cwd,
      env: {
        ...process.env,
        PATH: extendedPath,
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
        CVRAY_APP_URL: `http://localhost:${port}`,
        CVRAY_DATA_DIR: path.join(cwd, "data"),
        COLUMNS: String(cols),
        LINES: String(rows),
      },
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  // shortcut: replay buffer is raw text capped at MAX_REPLAY_CHARS, upgrade to a headless xterm snapshot if replay garbles.
  const session = { agent, bridge, resolved, ws: null, replay: "", exitCode: null };
  const decoder = new StringDecoder("utf8");
  let stdoutBuffer = "";

  const output = (data) => {
    session.replay = (session.replay + data).slice(-MAX_REPLAY_CHARS);
    if (session.ws) safeSend(session.ws, { type: "output", data });
  };
  const emitExit = (code) => {
    if (session.exitCode !== null) return;
    const tail = decoder.end();
    if (tail) output(tail);
    session.exitCode = typeof code === "number" ? code : 0;
    if (sessions.get(agent) === session) sessions.delete(agent);
    if (session.ws) safeSend(session.ws, { type: "exit", code: session.exitCode });
  };

  if (resolved.notice) output(resolved.notice);

  bridge.stdout.on("data", (chunk) => {
    stdoutBuffer += chunk.toString("utf8");
    const lines = stdoutBuffer.split("\n");
    stdoutBuffer = lines.pop() ?? "";
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg.type === "output" && typeof msg.data === "string") {
        const text = decoder.write(Buffer.from(msg.data, "base64"));
        if (text) output(text);
      } else if (msg.type === "exit") {
        emitExit(msg.code);
      }
    }
  });
  bridge.stderr.on("data", (chunk) => {
    const errText = chunk.toString("utf8");
    if (errText.trim()) output(`\r\n\x1b[31m${errText}\x1b[0m`);
  });
  bridge.on("error", (err) => {
    output(`\r\n\x1b[31m[cvray] Failed to start PTY bridge: ${err.message}\x1b[0m\r\n`);
    emitExit(1);
  });
  bridge.on("close", (code) => emitExit(code));
  return session;
}

/* --------- Terminal WebSocket Session --------- */

export function attachTerminalSession(ws, url, port) {
  const rawAgent = (url.searchParams.get("agent") || "shell").toLowerCase();
  const agent = VALID_AGENTS.has(rawAgent) ? rawAgent : "shell";
  const cols = clampInt(url.searchParams.get("cols"), 100, 2, 500);
  const rows = clampInt(url.searchParams.get("rows"), 30, 1, 200);

  let session = sessions.get(agent);
  if (session && url.searchParams.get("restart") === "1") {
    sessions.delete(agent);
    killBridge(session.bridge);
    session = undefined;
  }
  if (!session) {
    session = createSession(agent, cols, rows, port);
    sessions.set(agent, session);
  }
  // Newest tab wins; the old socket is detached, not killing the PTY.
  if (session.ws && session.ws !== ws) session.ws.close();
  session.ws = ws;
  const { bridge, resolved } = session;

  safeSend(ws, { type: "ready", agent, command: resolved.command, cwd: process.cwd() });
  if (session.replay) safeSend(ws, { type: "output", data: session.replay });
  if (session.exitCode !== null) safeSend(ws, { type: "exit", code: session.exitCode });

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : raw.toString("utf8"));
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object" || !bridge.stdin || bridge.stdin.destroyed) return;
    if (msg.type === "input" && typeof msg.data === "string") {
      bridge.stdin.write(`${JSON.stringify({ type: "input", data: msg.data })}\n`);
    } else if (msg.type === "resize") {
      const c = clampInt(msg.cols, cols, 2, 500);
      const r = clampInt(msg.rows, rows, 1, 200);
      bridge.stdin.write(`${JSON.stringify({ type: "resize", cols: c, rows: r })}\n`);
    }
  });

  const detach = () => {
    if (session.ws === ws) session.ws = null;
  };
  ws.on("close", detach);
  ws.on("error", detach);
}

/* --------- Shutdown --------- */

export function killAllSessions() {
  for (const session of sessions.values()) killBridge(session.bridge);
  sessions.clear();
}
