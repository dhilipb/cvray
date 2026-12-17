import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

/* --------- Paths & Directory Management --------- */

export function getDataDir(): string {
  const configured = process.env.CVRAY_DATA_DIR?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), "data");
}

export function getProfilesDir(): string {
  return path.join(getDataDir(), "profiles");
}

export function getJobsDir(): string {
  return path.join(getDataDir(), "jobs");
}

export function getContextFilePath(): string {
  return path.join(getDataDir(), ".context.json");
}

export async function ensureDataDirs(): Promise<void> {
  await fs.mkdir(getProfilesDir(), { recursive: true });
  await fs.mkdir(getJobsDir(), { recursive: true });
}

/* --------- ID Validation & Generation --------- */

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,120}$/;

export function isSafeId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

export function generateId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = crypto.randomBytes(5).toString("hex");
  return `${prefix}_${stamp}_${rand}`;
}

/* --------- Atomic File Operations --------- */

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  const payload = JSON.stringify(data, null, 2) + "\n";
  await fs.writeFile(tmpPath, payload, "utf8");
  await fs.rename(tmpPath, filePath);
}

export async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return null;
    console.error(`Failed to read JSON file ${filePath}:`, err);
    return null;
  }
}

export async function listJsonFiles<T>(dir: string): Promise<T[]> {
  await fs.mkdir(dir, { recursive: true });
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const items: T[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry.isFile() || !entry.name.endsWith(".json") || entry.name.startsWith(".")) {
      continue;
    }
    const parsed = await readJsonSafe<T>(path.join(dir, entry.name));
    if (parsed !== null) {
      items.push(parsed);
    }
  }
  return items;
}

export async function deleteFileIfExists(filePath: string): Promise<boolean> {
  try {
    await fs.unlink(filePath);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return false;
    throw err;
  }
}
