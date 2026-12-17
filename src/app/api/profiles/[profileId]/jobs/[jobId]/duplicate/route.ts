import { NextRequest, NextResponse } from "next/server";
import { duplicateJob } from "@/lib/store";
import { jsonError, serverError } from "../../../../_lib";

/* --------- Route Config & Duplicate Job Application --------- */

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ profileId: string; jobId: string }> },
) {
  try {
    const { profileId, jobId } = await params;
    const job = await duplicateJob(jobId, profileId);
    if (!job) return jsonError("Job application not found", 404);

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Duplicate Job Error:", error);
  }
}
