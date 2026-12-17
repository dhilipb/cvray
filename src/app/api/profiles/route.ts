import { NextRequest, NextResponse } from "next/server";
import { createProfile, listProfiles } from "@/lib/store";
import {
  createStarterCv,
  jsonError,
  parseBody,
  profileCreateSchema,
  serverError,
  toPublicProfile,
} from "./_lib";

/* --------- Route Config --------- */

export const dynamic = "force-dynamic";

/* --------- List Profiles --------- */

export async function GET() {
  try {
    const profiles = await listProfiles();
    return NextResponse.json({ success: true, profiles });
  } catch (error: unknown) {
    return serverError("Fetch Profiles Error:", error);
  }
}

/* --------- Create Profile --------- */

export async function POST(req: NextRequest) {
  try {
    const parsed = await parseBody(req, profileCreateSchema);
    if ("error" in parsed) return parsed.error;

    const { name, description, parsedProfileJson } = parsed.data;
    let serializedCv: string;
    let email: string | null = null;

    if (typeof parsedProfileJson === "string") {
      serializedCv = parsedProfileJson;
      try {
        const obj = JSON.parse(serializedCv) as { email?: unknown };
        if (typeof obj.email === "string" && obj.email.trim()) {
          email = obj.email.trim();
        }
      } catch {
        // Already validated by schema
      }
    } else if (parsedProfileJson) {
      serializedCv = JSON.stringify(parsedProfileJson);
      if (serializedCv.length > 2_000_000) {
        return jsonError("Profile data too large", 413);
      }
      if (typeof parsedProfileJson.email === "string" && parsedProfileJson.email.trim()) {
        email = parsedProfileJson.email.trim();
      }
    } else {
      serializedCv = JSON.stringify(createStarterCv(name));
    }

    const created = await createProfile({
      name,
      description: description ?? null,
      email,
      originalCvText: "",
      parsedProfileJson: serializedCv,
    });

    return NextResponse.json({ success: true, profile: toPublicProfile(created) });
  } catch (error: unknown) {
    return serverError("Create Profile Error:", error);
  }
}
