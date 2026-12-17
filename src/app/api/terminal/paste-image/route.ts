import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getDataDir } from "@/lib/store";

export const dynamic = "force-dynamic";

/* --------- Constants --------- */

const MAX_BYTES = 10 * 1024 * 1024;
const EXT_BY_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

/* --------- Route --------- */

/** Saves a pasted clipboard image under data/uploads and returns its absolute path. */
export async function POST(req: NextRequest) {
  const ext = EXT_BY_TYPE[req.headers.get("content-type") ?? ""];
  if (!ext) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 415 });
  }
  const buffer = Buffer.from(await req.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    return NextResponse.json({ error: "Image empty or over 10MB" }, { status: 413 });
  }
  const dir = path.join(getDataDir(), "uploads");
  await fs.mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `paste-${Date.now()}.${ext}`);
  await fs.writeFile(filePath, buffer);
  return NextResponse.json({ path: filePath });
}
