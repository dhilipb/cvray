import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getDataDir } from "@/lib/store";
import { serverError } from "@/app/api/profiles/_lib";

export const dynamic = "force-dynamic";

/* --------- Constants & Helpers --------- */

const MAX_BYTES = 10 * 1024 * 1024;
const EXT_BY_TYPE = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/gif", "gif"],
  ["image/webp", "webp"],
]);

function matchesImageMagic(buf: Buffer, ext: string): boolean {
  if (ext === "png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === "jpg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === "gif") {
    return (
      buf.length >= 6 &&
      buf[0] === 0x47 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x38 &&
      (buf[4] === 0x37 || buf[4] === 0x39) &&
      buf[5] === 0x61
    );
  }
  if (ext === "webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

async function readBoundedBody(req: NextRequest, maxBytes: number): Promise<Buffer | "too_large"> {
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return "too_large";
  }
  if (!req.body) return Buffer.alloc(0);

  const reader = req.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return "too_large";
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, total);
}

/* --------- Route --------- */

/** Saves a pasted clipboard image under data/uploads and returns its path. */
export async function POST(req: NextRequest) {
  try {
    const rawType = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const ext = EXT_BY_TYPE.get(rawType);
    if (!ext) {
      return NextResponse.json({ error: "Unsupported image type" }, { status: 415 });
    }

    const buffer = await readBoundedBody(req, MAX_BYTES);
    if (buffer === "too_large" || buffer.length === 0) {
      return NextResponse.json({ error: "Image empty or over 10MB" }, { status: 413 });
    }
    if (!matchesImageMagic(buffer, ext)) {
      return NextResponse.json({ error: "Invalid image file contents" }, { status: 415 });
    }

    const dir = path.join(getDataDir(), "uploads");
    await fs.mkdir(dir, { recursive: true });
    const suffix = crypto.randomBytes(4).toString("hex");
    const filePath = path.join(dir, `paste-${Date.now()}-${suffix}.${ext}`);
    await fs.writeFile(filePath, buffer);
    return NextResponse.json({ path: filePath });
  } catch (error: unknown) {
    return serverError("Paste Image Error:", error);
  }
}
