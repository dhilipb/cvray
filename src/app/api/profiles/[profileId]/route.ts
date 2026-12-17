import { NextRequest, NextResponse } from "next/server";
import { nullIfNotFound, prisma } from "@/lib/prisma";
import {
  getUserId,
  jsonError,
  parseBody,
  profileUpdateSchema,
  serverError,
  unauthorized,
} from "../_lib";

type Params = { params: Promise<{ profileId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();

    const profile = await prisma.userProfile.findFirst({
      where: { id: profileId, userId },
      // Raw extracted CV text is large and no client reads it
      omit: { originalCvText: true },
    });
    if (!profile) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true, profile });
  } catch (error: unknown) {
    return serverError("Fetch Profile Error:", error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();

    const parsed = await parseBody(req, profileUpdateSchema);
    if ("error" in parsed) return parsed.error;
    const { name, description, parsedProfileJson } = parsed.data;

    const json = parsedProfileJson ? JSON.stringify(parsedProfileJson) : undefined;
    if (json && json.length > 2_000_000) return jsonError("Profile data too large", 413);

    // Ownership in the write itself: one round-trip, no check-then-act race
    const profile = await prisma.userProfile
      .update({
        where: { id: profileId, userId },
        data: { name, description, parsedProfileJson: json },
        omit: { originalCvText: true },
      })
      .catch(nullIfNotFound);
    if (!profile) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true, profile });
  } catch (error: unknown) {
    return serverError("Update Profile Error:", error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const userId = await getUserId();
    if (!userId) return unauthorized();

    // Explicit child delete: don't rely on DB-level FK cascade being enabled.
    // Both filters carry the owner, so a foreign profileId deletes nothing.
    const [, { count }] = await prisma.$transaction([
      prisma.jobApplication.deleteMany({
        where: { userProfileId: profileId, userProfile: { userId } },
      }),
      prisma.userProfile.deleteMany({ where: { id: profileId, userId } }),
    ]);
    if (!count) return jsonError("Profile not found", 404);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return serverError("Delete Profile Error:", error);
  }
}
