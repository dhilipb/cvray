import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

/* --------- Constants & Path Resolution --------- */

const VALID_AGENTS = new Set(["claude", "gemini", "agy", "shell"]);
const AGENT_HINTS = {
  claude: "npm i -g @anthropic-ai/claude-code",
  gemini: "npm i -g @google/gemini-cli",
  agy: "install Antigravity CLI (`agy`) and ensure it is on PATH",
};

function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

export function buildExtendedPath(cwd) {
  const candidates = [
    path.join(cwd, "bin"),
    path.dirname(process.execPath),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    path.join(os.homedir(), ".local", "bin"),
    ...(process.env.PATH || "").split(path.delimiter),
  ];
  const seen = new Set();
  const ordered = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const entry = candidates[i];
    if (entry && !seen.has(entry)) {
      seen.add(entry);
      ordered.push(entry);
    }
  }
  return ordered.join(path.delimiter);
}

function findExecutable(binaryName, extendedPath) {
  const dirs = extendedPath.split(path.delimiter);
  for (let i = 0; i < dirs.length; i += 1) {
    if (!dirs[i]) continue;
    const candidate = path.join(dirs[i], binaryName);
    try {
      if (fs.statSync(candidate).isFile()) {
        fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      }
    } catch {
      // Continue searching PATH entries
    }
  }
  return null;
}

export function resolveAgentCommand(agent, extendedPath) {
  const shellPath = process.env.SHELL || "/bin/zsh";
  if (agent === "shell") return { command: shellPath, args: [], notice: null };
  const found = findExecutable(agent, extendedPath);
  if (found) return { command: found, args: [], notice: null };
  const hint = AGENT_HINTS[agent] || `ensure '${agent}' is installed on PATH`;
  const notice =
    `\r\n\x1b[38;2;217;119;6m[cvray]\x1b[0m \x1b[1m${agent}\x1b[0m CLI was not found on PATH.\r\n` +
    `\x1b[38;2;156;163;175mInstall hint: ${hint}\r\n` +
    `Falling back to ${shellPath} — cvray CLI is ready on PATH.\x1b[0m\r\n\r\n`;
  return { command: shellPath, args: [], notice };
}

function safeSend(ws, payload) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

/* --------- Terminal WebSocket Session --------- */

export function attachTerminalSession(ws, url, port) {
  const cwd = process.cwd();
  const rawAgent = (url.searchParams.get("agent") || "shell").toLowerCase();
  const agent = VALID_AGENTS.has(rawAgent) ? rawAgent : "shell";
  const cols = clampInt(url.searchParams.get("cols"), 100, 2, 500);
  const rows = clampInt(url.searchParams.get("rows"), 30, 1, 200);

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

  const utf8Decoder = new StringDecoder("utf8");
  let stdoutBuffer = "";
  let exitEmitted = false;
  let cleanedUp = false;

  const emitExit = (code) => {
    if (exitEmitted) return;
    const tail = utf8Decoder.end();
    if (tail) safeSend(ws, { type: "output", data: tail });
    exitEmitted = true;
    safeSend(ws, { type: "exit", code: typeof code === "number" ? code : 0 });
  };

  safeSend(ws, { type: "ready", agent, command: resolved.command, cwd });
  if (resolved.notice) safeSend(ws, { type: "output", data: resolved.notice });

  /* --------- Bridge Stdout -> WebSocket --------- */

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
        const text = utf8Decoder.write(Buffer.from(msg.data, "base64"));
        if (text) safeSend(ws, { type: "output", data: text });
      } else if (msg.type === "exit") {
        emitExit(msg.code);
      }
    }
  });

  bridge.stderr.on("data", (chunk) => {
    const errText = chunk.toString("utf8");
    if (errText.trim()) safeSend(ws, { type: "output", data: `\r\n\x1b[31m${errText}\x1b[0m` });
  });

  bridge.on("error", (err) => {
    safeSend(ws, {
      type: "output",
      data: `\r\n\x1b[31m[cvray] Failed to start PTY bridge: ${err.message}\x1b[0m\r\n`,
    });
    emitExit(1);
  });

  bridge.on("close", (code) => emitExit(code));

  /* --------- WebSocket -> Bridge Stdin & Cleanup --------- */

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

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    try {
      if (bridge.stdin && !bridge.stdin.destroyed) bridge.stdin.end();
    } catch {
      // Ignore closed stdin
    }
    if (bridge.exitCode === null && !bridge.killed) {
      bridge.kill("SIGTERM");
      const killTimer = setTimeout(() => {
        if (bridge.exitCode === null && !bridge.killed) bridge.kill("SIGKILL");
      }, 1500);
      killTimer.unref();
    }
  };

  ws.on("close", cleanup);
  ws.on("error", cleanup);
}
