import { NextRequest, NextResponse } from "next/server";
import { deleteProfile, getProfile, updateProfile } from "@/lib/store";
import { jsonError, parseBody, profileUpdateSchema, serverError, toPublicProfile } from "../_lib";

/* --------- Route Config & Types --------- */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ profileId: string }> };

/* --------- Get Profile --------- */

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const profile = await getProfile(profileId);
    if (!profile) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true, profile: toPublicProfile(profile) });
  } catch (error: unknown) {
    return serverError("Fetch Profile Error:", error);
  }
}

/* --------- Update Profile --------- */

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const parsed = await parseBody(req, profileUpdateSchema);
    if ("error" in parsed) return parsed.error;
    const { name, description, parsedProfileJson } = parsed.data;

    const json = parsedProfileJson ? JSON.stringify(parsedProfileJson) : undefined;
    if (json && json.length > 2_000_000) return jsonError("Profile data too large", 413);

    const email =
      parsedProfileJson && typeof parsedProfileJson.email === "string"
        ? parsedProfileJson.email.trim() || null
        : undefined;

    const profile = await updateProfile(profileId, {
      name,
      description,
      email,
      parsedProfileJson: json,
    });
    if (!profile) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true, profile: toPublicProfile(profile) });
  } catch (error: unknown) {
    return serverError("Update Profile Error:", error);
  }
}

/* --------- Delete Profile --------- */

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const deleted = await deleteProfile(profileId);
    if (!deleted) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return serverError("Delete Profile Error:", error);
  }
}
