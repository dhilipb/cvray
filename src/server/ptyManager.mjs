import { spawn } from "node:child_process";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";
import {
  appendReplay,
  buildChildEnv,
  killBridge,
  MAX_STDOUT_BUFFER_CHARS,
  safeSend,
  writeBridgeMessage,
  WS_CLOSE_REPLACED,
} from "./ptyHelpers.mjs";
import { buildExtendedPath, clampInt, resolveAgentCommand, VALID_AGENTS } from "./ptyResolve.mjs";

/* --------- Persistent Sessions (survive page refresh) --------- */

const sessions = new Map(); // agent -> session

function createSession(agent, cols, rows, port) {
  const cwd = process.cwd();
  const extendedPath = buildExtendedPath(cwd);
  const resolved = resolveAgentCommand(agent, extendedPath);
  const bridge = spawn(
    "python3",
    [path.join(cwd, "scripts", "pty-bridge.py"), resolved.command, ...resolved.args],
    {
      cwd,
      env: buildChildEnv(cwd, extendedPath, port, cols, rows),
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  // Prevent unhandled EPIPE if the bridge exits while a client sends input/resize.
  bridge.stdin.on("error", () => {});

  const session = {
    agent,
    bridge,
    resolved,
    ws: null,
    replayChunks: [],
    replayChars: 0,
    exitCode: null,
  };
  const decoder = new StringDecoder("utf8");
  let stdoutBuffer = "";

  const output = (data) => {
    appendReplay(session, data);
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
    if (stdoutBuffer.length > MAX_STDOUT_BUFFER_CHARS) {
      stdoutBuffer = stdoutBuffer.slice(-MAX_STDOUT_BUFFER_CHARS);
    }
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
  const isReattach = Boolean(session && url.searchParams.get("restart") !== "1");
  if (session && url.searchParams.get("restart") === "1") {
    sessions.delete(agent);
    killBridge(session.bridge);
    session = undefined;
  }
  if (!session) {
    session = createSession(agent, cols, rows, port);
    sessions.set(agent, session);
  }
  // Newest tab wins; close old socket with custom code so it doesn't fight-reconnect.
  if (session.ws && session.ws !== ws) {
    try {
      session.ws.close(WS_CLOSE_REPLACED, "Session attached in another tab");
    } catch {
      // Already closing
    }
  }
  session.ws = ws;
  const { bridge, resolved } = session;

  safeSend(ws, { type: "ready", agent, command: path.basename(resolved.command) });
  if (session.replayChunks.length > 0) {
    safeSend(ws, { type: "output", data: session.replayChunks.join("") });
  }
  if (isReattach && session.exitCode === null) {
    writeBridgeMessage(bridge, { type: "resize", cols, rows });
  }
  if (session.exitCode !== null) safeSend(ws, { type: "exit", code: session.exitCode });

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : raw.toString("utf8"));
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "input" && typeof msg.data === "string") {
      writeBridgeMessage(bridge, { type: "input", data: msg.data });
    } else if (msg.type === "resize") {
      const c = clampInt(msg.cols, cols, 2, 500);
      const r = clampInt(msg.rows, rows, 1, 200);
      writeBridgeMessage(bridge, { type: "resize", cols: c, rows: r });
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
