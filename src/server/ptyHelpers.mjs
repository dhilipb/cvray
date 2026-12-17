import path from "node:path";

/* --------- Constants --------- */

export const MAX_REPLAY_CHARS = 200_000;
export const MAX_STDOUT_BUFFER_CHARS = 2 * 1024 * 1024;
export const WS_CLOSE_REPLACED = 4000;

const SENSITIVE_ENV_KEYS = new Set([
  "DATABASE_URL",
  "DIRECT_URL",
  "NEXTAUTH_SECRET",
  "NEXTAUTH_URL",
]);

/* --------- Process & Socket Helpers --------- */

export function safeSend(ws, payload) {
  if (!ws || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Socket closed mid-send
  }
}

export function buildChildEnv(cwd, extendedPath, port, cols, rows) {
  const env = {};
  const entries = Object.entries(process.env);
  for (let i = 0; i < entries.length; i += 1) {
    const [key, val] = entries[i];
    if (!SENSITIVE_ENV_KEYS.has(key) && val !== undefined) {
      env[key] = val;
    }
  }
  env.PATH = extendedPath;
  env.TERM = "xterm-256color";
  env.COLORTERM = "truecolor";
  env.CVRAY_APP_URL = `http://localhost:${port}`;
  env.CVRAY_DATA_DIR = path.join(cwd, "data");
  env.COLUMNS = String(cols);
  env.LINES = String(rows);
  return env;
}

export function appendReplay(session, chunk) {
  if (!chunk) return;
  const bounded = chunk.length > MAX_REPLAY_CHARS ? chunk.slice(-MAX_REPLAY_CHARS) : chunk;
  session.replayChunks.push(bounded);
  session.replayChars += bounded.length;
  while (session.replayChars > MAX_REPLAY_CHARS && session.replayChunks.length > 1) {
    const dropped = session.replayChunks.shift();
    session.replayChars -= dropped.length;
  }
}

export function writeBridgeMessage(bridge, payload) {
  if (!bridge.stdin || bridge.stdin.destroyed || !bridge.stdin.writable) return;
  try {
    bridge.stdin.write(`${JSON.stringify(payload)}\n`);
  } catch {
    // Bridge exited concurrently
  }
}

export function killBridge(bridge) {
  try {
    if (bridge.stdin && !bridge.stdin.destroyed) bridge.stdin.end();
  } catch {
    // Ignore closed stdin
  }
  if (bridge.exitCode === null && bridge.signalCode === null) {
    try {
      bridge.kill("SIGTERM");
    } catch {
      return;
    }
    setTimeout(() => {
      if (bridge.exitCode === null && bridge.signalCode === null) {
        try {
          bridge.kill("SIGKILL");
        } catch {
          // Process already exited
        }
      }
    }, 1500).unref();
  }
}
