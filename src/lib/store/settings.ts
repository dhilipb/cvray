import path from "path";
import type { AppSettings, TerminalAgentId } from "@/lib/types";
import { atomicWriteJson, ensureDataDirs, getDataDir, readJsonSafe, withFileLock } from "./fsUtils";

/* --------- Settings File Path --------- */

const VALID_AGENTS: readonly TerminalAgentId[] = ["claude", "gemini", "agy", "shell"];

export function getSettingsFilePath(): string {
  return path.join(getDataDir(), "settings.json");
}

function isTerminalAgentId(val: unknown): val is TerminalAgentId {
  return typeof val === "string" && (VALID_AGENTS as readonly string[]).includes(val);
}

/* --------- Settings Operations --------- */

export async function getAppSettings(): Promise<AppSettings> {
  await ensureDataDirs();
  const stored = await readJsonSafe<Partial<AppSettings>>(getSettingsFilePath());
  const aiAgent: TerminalAgentId = isTerminalAgentId(stored?.aiAgent) ? stored.aiAgent : "claude";
  return {
    aiAgent,
    updatedAt: typeof stored?.updatedAt === "string" ? stored.updatedAt : new Date().toISOString(),
  };
}

export async function updateAppSettings(patch: {
  aiAgent?: TerminalAgentId;
}): Promise<AppSettings> {
  return withFileLock("settings", async () => {
    const current = await getAppSettings();
    const next: AppSettings = {
      aiAgent: patch.aiAgent && isTerminalAgentId(patch.aiAgent) ? patch.aiAgent : current.aiAgent,
      updatedAt: new Date().toISOString(),
    };
    await atomicWriteJson(getSettingsFilePath(), next);
    return next;
  });
}
