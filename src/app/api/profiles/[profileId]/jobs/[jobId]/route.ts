import { NextRequest, NextResponse } from "next/server";
import { deleteJob, getJobWithProfile, updateJob } from "@/lib/store";
import { jobUpdateSchema, jsonError, parseBody, serverError } from "../../../_lib";

/* --------- Route Config & Types --------- */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ profileId: string; jobId: string }> };

/* --------- Get Job Application --------- */

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { profileId, jobId } = await params;
    const job = await getJobWithProfile(jobId, profileId);
    if (!job) return jsonError("Job application not found", 404);

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Fetch Job Error:", error);
  }
}

/* --------- Update Job Application --------- */

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { profileId, jobId } = await params;
    const parsed = await parseBody(req, jobUpdateSchema);
    if ("error" in parsed) return parsed.error;

    const job = await updateJob(jobId, parsed.data, profileId);
    if (!job) return jsonError("Job application not found", 404);

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Update Job Error:", error);
  }
}

export { PUT as PATCH };

/* --------- Delete Job Application --------- */

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { profileId, jobId } = await params;
    const deleted = await deleteJob(jobId, profileId);
    if (!deleted) return jsonError("Job application not found", 404);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return serverError("Delete Job Error:", error);
  }
}
