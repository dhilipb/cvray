import { constants as fsConstants } from "fs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";
import type { TerminalAgentId, TerminalAgentInfo } from "@/lib/types";
import { serverError } from "@/app/api/profiles/_lib";

/* --------- Route Config & Agent Definitions --------- */

export const dynamic = "force-dynamic";

interface AgentSpec {
  id: Exclude<TerminalAgentId, "shell">;
  label: string;
  command: string;
  accent: string;
}

const CLI_AGENTS: AgentSpec[] = [
  { id: "claude", label: "Claude Code", command: "claude", accent: "#D97706" },
  { id: "gemini", label: "Gemini CLI", command: "gemini", accent: "#3B82F6" },
  { id: "agy", label: "Agy CLI", command: "agy", accent: "#A855F7" },
];

const SHELL_ACCENT = "#10B981";
const CACHE_TTL_MS = 30_000;

let cachedAgents: { expiresAt: number; agents: TerminalAgentInfo[] } | null = null;

/* --------- Executable Path Discovery --------- */

async function isExecutableFile(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) return false;
    await fs.access(filePath, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function getSearchDirs(): Promise<string[]> {
  const home = os.homedir();
  const rawDirs: string[] = [];

  if (process.env.PATH) {
    const parts = process.env.PATH.split(path.delimiter);
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i].trim();
      if (part) rawDirs.push(part);
    }
  }

  rawDirs.push(
    "/opt/homebrew/bin",
    "/usr/local/bin",
    path.join(home, ".local", "bin"),
    path.dirname(process.execPath),
  );

  // Include any nvm-managed Node bin directories
  const nvmVersionsDir = path.join(home, ".nvm", "versions", "node");
  try {
    const entries = await fs.readdir(nvmVersionsDir, { withFileTypes: true });
    for (let i = 0; i < entries.length; i += 1) {
      if (entries[i].isDirectory()) {
        rawDirs.push(path.join(nvmVersionsDir, entries[i].name, "bin"));
      }
    }
  } catch {
    // ~/.nvm not present
  }

  const seen = new Set<string>();
  const unique: string[] = [];
  for (let i = 0; i < rawDirs.length; i += 1) {
    const dir = rawDirs[i];
    if (!seen.has(dir)) {
      seen.add(dir);
      unique.push(dir);
    }
  }
  return unique;
}

async function findExecutable(command: string, searchDirs: string[]): Promise<string | null> {
  for (let i = 0; i < searchDirs.length; i += 1) {
    const candidate = path.join(searchDirs[i], command);
    if (await isExecutableFile(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function detectShell(): Promise<{ command: string; resolvedPath: string | null }> {
  const candidates: string[] = [];
  if (process.env.SHELL?.trim()) {
    candidates.push(process.env.SHELL.trim());
  }
  candidates.push("/bin/zsh", "/bin/bash", "/bin/sh");

  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    if (await isExecutableFile(candidate)) {
      return { command: path.basename(candidate), resolvedPath: candidate };
    }
  }
  return { command: "sh", resolvedPath: null };
}

/* --------- List Available Terminal Agents --------- */

export async function GET() {
  try {
    const now = Date.now();
    if (cachedAgents && now < cachedAgents.expiresAt) {
      return NextResponse.json({ success: true, agents: cachedAgents.agents });
    }

    const searchDirs = await getSearchDirs();
    const [resolvedPaths, shell] = await Promise.all([
      Promise.all(CLI_AGENTS.map((spec) => findExecutable(spec.command, searchDirs))),
      detectShell(),
    ]);

    const agents: TerminalAgentInfo[] = [];
    for (let i = 0; i < CLI_AGENTS.length; i += 1) {
      const spec = CLI_AGENTS[i];
      const resolvedPath = resolvedPaths[i];
      agents.push({
        id: spec.id,
        label: spec.label,
        command: spec.command,
        available: resolvedPath !== null,
        path: resolvedPath,
        accent: spec.accent,
      });
    }

    agents.push({
      id: "shell",
      label: "Shell",
      command: shell.command,
      available: shell.resolvedPath !== null,
      path: shell.resolvedPath,
      accent: SHELL_ACCENT,
    });

    cachedAgents = { expiresAt: now + CACHE_TTL_MS, agents };
    return NextResponse.json({ success: true, agents });
  } catch (error: unknown) {
    return serverError("Detect Terminal Agents Error:", error);
  }
}
