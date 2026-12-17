import { NextResponse } from "next/server";
import { seedSampleWorkspace } from "@/lib/store";
import { serverError, toPublicProfile } from "@/app/api/profiles/_lib";

/* --------- Route Config & Seed Sample Workspace --------- */

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const { profile, job } = await seedSampleWorkspace();
    return NextResponse.json({
      success: true,
      profile: toPublicProfile(profile),
      job,
    });
  } catch (error: unknown) {
    return serverError("Seed Workspace Error:", error);
  }
}
