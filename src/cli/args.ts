import fs from "fs/promises";
import path from "path";

/* --------- Types --------- */

export interface ParsedArgs {
  positionals: string[];
  flags: Record<string, string | boolean>;
}

const BOOLEAN_FLAGS = new Set(["json", "stdin", "help", "h", "version", "v"]);

/* --------- Argument Parser --------- */

export function parseArgs(argv: string[]): ParsedArgs {
  const positionals: string[] = [];
  const flags = Object.create(null) as Record<string, string | boolean>;
  let endOfFlags = false;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];

    if (endOfFlags) {
      positionals.push(token);
      continue;
    }

    if (token === "--") {
      endOfFlags = true;
      continue;
    }

    if (token === "-h") {
      flags.help = true;
      continue;
    }

    if (token === "-v") {
      flags.version = true;
      continue;
    }

    if (token.startsWith("--") && token.length > 2) {
      const body = token.slice(2);
      const eqIdx = body.indexOf("=");
      if (eqIdx !== -1) {
        const key = body.slice(0, eqIdx);
        const val = body.slice(eqIdx + 1);
        flags[key] = val;
        continue;
      }

      if (BOOLEAN_FLAGS.has(body)) {
        flags[body] = true;
        continue;
      }

      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[body] = next;
        i += 1;
      } else {
        flags[body] = true;
      }
      continue;
    }

    positionals.push(token);
  }

  return { positionals, flags };
}

/* --------- Flag Helpers --------- */

export function getStringFlag(parsed: ParsedArgs, name: string): string | undefined {
  const val = parsed.flags[name];
  if (typeof val === "string") return val;
  return undefined;
}

export function getBoolFlag(parsed: ParsedArgs, name: string): boolean {
  const val = parsed.flags[name];
  if (val === true) return true;
  if (typeof val === "string") {
    return val === "true" || val === "1";
  }
  return false;
}

export function requireStringFlag(parsed: ParsedArgs, name: string, hint?: string): string {
  const val = getStringFlag(parsed, name);
  if (!val || !val.trim()) {
    die(hint ?? `Missing required flag --${name}`);
  }
  return val;
}

/* --------- Input Helpers --------- */

export async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) {
    die("No stdin provided. Pipe data or use --file <path>.");
  }
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function readTextFile(filePath: string): Promise<string> {
  const resolved = path.resolve(process.cwd(), filePath);
  try {
    return await fs.readFile(resolved, "utf8");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    die(`Failed to read file "${filePath}": ${message}`);
  }
}

/* --------- Output Helpers --------- */

export function printJson(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

export function truncate(text: string, maxLen: number): string {
  const chars = Array.from(text);
  if (chars.length <= maxLen) return text;
  return `${chars.slice(0, Math.max(0, maxLen - 1)).join("")}…`;
}

export function printTable(headers: string[], rows: string[][]): void {
  const widths: number[] = [];
  for (let c = 0; c < headers.length; c += 1) {
    widths.push(headers[c].length);
  }

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < headers.length; c += 1) {
      const cell = row[c] ?? "";
      if (cell.length > widths[c]) {
        widths[c] = cell.length;
      }
    }
  }

  const formatRow = (cells: string[]): string => {
    const parts: string[] = [];
    for (let c = 0; c < headers.length; c += 1) {
      const cell = cells[c] ?? "";
      parts.push(c === headers.length - 1 ? cell : cell.padEnd(widths[c], " "));
    }
    return parts.join("  ");
  };

  const divider: string[] = [];
  for (let c = 0; c < headers.length; c += 1) {
    divider.push("-".repeat(widths[c]));
  }

  process.stdout.write(`${formatRow(headers)}\n`);
  process.stdout.write(`${formatRow(divider)}\n`);
  for (let r = 0; r < rows.length; r += 1) {
    process.stdout.write(`${formatRow(rows[r])}\n`);
  }
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(0, 10);
}

export function die(message: string, code = 1): never {
  process.stderr.write(`Error: ${message}\n`);
  process.exit(code);
}
