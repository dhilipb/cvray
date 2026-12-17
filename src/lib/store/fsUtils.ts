import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

/* --------- Paths & Directory Management --------- */

const ensuredDirs = new Set<string>();
const fileLocks = new Map<string, Promise<void>>();
const MAX_CACHE_ENTRIES = 500;
const LIST_CONCURRENCY = 16;

interface CachedJsonEntry {
  mtimeMs: number;
  size: number;
  value: unknown;
}

const jsonCache = new Map<string, CachedJsonEntry>();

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
  const dataDir = getDataDir();
  if (ensuredDirs.has(dataDir)) return;
  await Promise.all([
    fs.mkdir(getProfilesDir(), { recursive: true }),
    fs.mkdir(getJobsDir(), { recursive: true }),
  ]);
  ensuredDirs.add(dataDir);
}

/* --------- ID Validation, Path Guard & Locking --------- */

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,120}$/;

export function isSafeId(id: string): boolean {
  return SAFE_ID_RE.test(id);
}

export function generateId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = crypto.randomBytes(5).toString("hex");
  return `${prefix}_${stamp}_${rand}`;
}

export function resolveSafeFilePath(baseDir: string, fileName: string): string | null {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, fileName);
  if (!resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)) return null;
  return resolvedTarget;
}

export async function withFileLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = fileLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prev.then(() => gate);
  fileLocks.set(key, tail);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (fileLocks.get(key) === tail) {
      fileLocks.delete(key);
    }
  }
}

/* --------- Atomic & Cached JSON File Operations --------- */

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  const payload = JSON.stringify(data, null, 2) + "\n";
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(tmpPath, payload, "utf8");
    await fs.rename(tmpPath, filePath);
    jsonCache.delete(filePath);
  } catch (err) {
    ensuredDirs.delete(getDataDir());
    jsonCache.delete(filePath);
    await fs.unlink(tmpPath).catch(() => {});
    throw err;
  }
}

export async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const stat = await fs.lstat(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) return null;

    const cached = jsonCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      return structuredClone(cached.value) as T;
    }

    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as T;
    if (jsonCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = jsonCache.keys().next().value;
      if (oldest !== undefined) jsonCache.delete(oldest);
    }
    jsonCache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, value: parsed });
    return structuredClone(parsed);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") {
      jsonCache.delete(filePath);
      return null;
    }
    console.error(`Failed to read JSON file ${filePath}:`, err);
    return null;
  }
}

export async function listJsonEntries<T>(
  dir: string,
): Promise<Array<{ fileName: string; data: T }>> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }

  const fileNames: string[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.isFile() && entry.name.endsWith(".json") && !entry.name.startsWith(".")) {
      fileNames.push(entry.name);
    }
  }

  const results: Array<{ fileName: string; data: T }> = [];
  for (let i = 0; i < fileNames.length; i += LIST_CONCURRENCY) {
    const slice = fileNames.slice(i, i + LIST_CONCURRENCY);
    const batch = await Promise.all(
      slice.map(async (fileName) => {
        const full = resolveSafeFilePath(dir, fileName);
        if (!full) return null;
        const data = await readJsonSafe<T>(full);
        return data !== null ? { fileName, data } : null;
      }),
    );
    for (let j = 0; j < batch.length; j += 1) {
      const item = batch[j];
      if (item !== null) results.push(item);
    }
  }
  return results;
}

export async function listJsonFiles<T>(dir: string): Promise<T[]> {
  const entries = await listJsonEntries<T>(dir);
  const items: T[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    items.push(entries[i].data);
  }
  return items;
}

export async function deleteFileIfExists(filePath: string): Promise<boolean> {
  jsonCache.delete(filePath);
  try {
    await fs.unlink(filePath);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return false;
    throw err;
  }
}
