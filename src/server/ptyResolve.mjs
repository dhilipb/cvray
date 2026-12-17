import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/* --------- Constants & Path Resolution --------- */

export const VALID_AGENTS = new Set(["claude", "gemini", "agy", "shell"]);
const AGENT_HINTS = {
  claude: "npm i -g @anthropic-ai/claude-code",
  gemini: "npm i -g @google/gemini-cli",
  agy: "install Antigravity CLI (`agy`) and ensure it is on PATH",
};

export function clampInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

export function buildExtendedPath(cwd) {
  const home = os.homedir();
  const candidates = [
    path.join(cwd, "bin"),
    path.dirname(process.execPath),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    path.join(home, ".local", "bin"),
    ...(process.env.PATH || "").split(path.delimiter),
  ];

  // Include nvm-managed Node bin directories so UI detection and PTY spawner agree.
  const nvmDir = path.join(home, ".nvm", "versions", "node");
  try {
    const entries = fs.readdirSync(nvmDir, { withFileTypes: true });
    for (let i = 0; i < entries.length; i += 1) {
      if (entries[i].isDirectory()) {
        candidates.push(path.join(nvmDir, entries[i].name, "bin"));
      }
    }
  } catch {
    // ~/.nvm not present
  }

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

function isExecutableFile(candidate) {
  try {
    if (!fs.statSync(candidate).isFile()) return false;
    fs.accessSync(candidate, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function findExecutable(binaryName, extendedPath) {
  const dirs = extendedPath.split(path.delimiter);
  for (let i = 0; i < dirs.length; i += 1) {
    if (!dirs[i]) continue;
    const candidate = path.join(dirs[i], binaryName);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

function resolveDefaultShell() {
  const candidates = [];
  if (process.env.SHELL && process.env.SHELL.trim()) {
    candidates.push(process.env.SHELL.trim());
  }
  candidates.push("/bin/zsh", "/bin/bash", "/bin/sh");
  for (let i = 0; i < candidates.length; i += 1) {
    if (isExecutableFile(candidates[i])) return candidates[i];
  }
  return "/bin/sh";
}

export function resolveAgentCommand(agent, extendedPath) {
  const shellPath = resolveDefaultShell();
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
