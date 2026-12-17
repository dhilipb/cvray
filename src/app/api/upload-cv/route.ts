import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { createProfile, getDataDir } from "@/lib/store";
import { createStarterCv, toPublicProfile } from "@/app/api/profiles/_lib";

export const dynamic = "force-dynamic";

/* --------- Constants & Helpers --------- */

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 500;
const ALLOWED_TYPES = new Set(["application/pdf", "text/plain"]);

function textField(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().slice(0, MAX_TEXT_LENGTH) : "";
}

function resolveMediaType(file: File): string | null {
  if (ALLOWED_TYPES.has(file.type)) return file.type;
  const ext = path.extname(file.name || "").toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".txt") return "text/plain";
  return null;
}

function hasValidContent(buffer: Buffer, mediaType: string): boolean {
  if (mediaType === "application/pdf") {
    // Allow optional UTF-8 BOM or leading whitespace before %PDF- header (within first 1024 bytes)
    const head = buffer.subarray(0, Math.min(buffer.length, 1024)).toString("latin1");
    return head.includes("%PDF-");
  }
  if (mediaType === "text/plain") {
    // Reject binary files disguised as text/plain (NUL byte in first 8 KiB)
    const sampleLen = Math.min(buffer.length, 8192);
    for (let i = 0; i < sampleLen; i += 1) {
      if (buffer[i] === 0) return false;
    }
    return true;
  }
  return false;
}

function deriveNameFromFile(fileName: string): string {
  return path
    .parse(fileName || "")
    .name.replace(/[_-]+/g, " ")
    .trim();
}

async function saveRawUpload(fileName: string, mediaType: string, buffer: Buffer): Promise<string> {
  const uploadsDir = path.join(getDataDir(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const forcedExt = mediaType === "application/pdf" ? ".pdf" : ".txt";
  const rawStem = path.parse(path.basename(fileName || "cv")).name;
  const sanitizedStem =
    rawStem
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^\.+/, "")
      .slice(0, 100) || "cv";
  const suffix = crypto.randomBytes(4).toString("hex");
  const fullPath = path.join(uploadsDir, `${Date.now()}-${suffix}-${sanitizedStem}${forcedExt}`);
  await fs.writeFile(fullPath, buffer);
  const rel = path.relative(process.cwd(), fullPath);
  return rel && !rel.startsWith("..") ? rel : fullPath;
}

/* --------- Upload & Create Base CV Profile --------- */

export async function POST(req: NextRequest) {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 64 * 1024) {
      return NextResponse.json({ error: "File too large (max 5 MB)" }, { status: 413 });
    }

    const formData = await req.formData();
    const fileEntry = formData.get("file");
    const file = fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;
    const name = textField(formData.get("name"));
    const description = textField(formData.get("description"));

    if (!file) {
      const profileName = name || "New Base CV";
      const starter = createStarterCv(profileName);
      const created = await createProfile({
        name: profileName,
        description: description || null,
        email: null,
        originalCvText: "",
        parsedProfileJson: JSON.stringify(starter),
      });
      return NextResponse.json({ success: true, profile: toPublicProfile(created) });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File too large (max 5 MB)" }, { status: 413 });
    }
    const mediaType = resolveMediaType(file);
    if (!mediaType) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File empty or too large (max 5 MB)" }, { status: 413 });
    }
    if (!hasValidContent(buffer, mediaType)) {
      return NextResponse.json({ error: "File contents do not match file type" }, { status: 415 });
    }

    const savedPath = await saveRawUpload(file.name, mediaType, buffer);
    const fallbackName = deriveNameFromFile(file.name);
    // Save raw CV and let the embedded AI CLI parse it.
    const profileName = name || fallbackName || "Base CV";
    if (mediaType === "text/plain") {
      const rawText = buffer.toString("utf8").trim();
      // Keep parsedProfileJson compact; full raw text lives in originalCvText + data/uploads/.
      const starter = createStarterCv(profileName, rawText.slice(0, 4000));
      const created = await createProfile({
        name: profileName,
        description: description || `Uploaded text CV saved at ${savedPath}`,
        email: null,
        originalCvText: rawText,
        parsedProfileJson: JSON.stringify(starter),
      });
      return NextResponse.json({
        success: true,
        profile: toPublicProfile(created),
        uploadedFilePath: savedPath,
        needsCliParse: true,
      });
    }

    const pdfNote = `Raw PDF saved at ${savedPath}. Use the AI CLI on the right to parse it into structured Base CV fields.`;
    const starter = createStarterCv(profileName, pdfNote);
    const created = await createProfile({
      name: profileName,
      description: description ? `${description} (${savedPath})` : pdfNote,
      email: null,
      originalCvText: pdfNote,
      parsedProfileJson: JSON.stringify(starter),
    });

    return NextResponse.json({
      success: true,
      profile: toPublicProfile(created),
      uploadedFilePath: savedPath,
      needsCliParse: true,
    });
  } catch (error: unknown) {
    console.error("CV Upload Error:", error);
    return NextResponse.json({ error: "Failed to process CV" }, { status: 500 });
  }
}
