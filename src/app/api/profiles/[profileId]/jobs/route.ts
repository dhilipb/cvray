import { NextRequest, NextResponse } from "next/server";
import { createJob, listJobs } from "@/lib/store";
import type { StoredJob } from "@/lib/types";
import { findProfile, jobCreateSchema, jsonError, parseBody, serverError } from "../../_lib";

/* --------- Route Config & Helpers --------- */

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ profileId: string }> };

function urlHost(url?: string | null): string | null {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

function stripTailoredCv(job: StoredJob): Omit<StoredJob, "tweakedCvJson"> {
  const { tweakedCvJson: _omitted, ...summary } = job;
  return summary;
}

/* --------- List Jobs for Profile --------- */

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const profile = await findProfile(profileId);
    if (!profile) return jsonError("Profile not found", 404);

    const rawJobs = await listJobs(profileId);
    const jobs: Omit<StoredJob, "tweakedCvJson">[] = [];
    for (let i = 0; i < rawJobs.length; i += 1) {
      jobs.push(stripTailoredCv(rawJobs[i]));
    }

    return NextResponse.json({
      success: true,
      jobs,
      profileName: profile.name,
    });
  } catch (error: unknown) {
    return serverError("Fetch Jobs Error:", error);
  }
}

/* --------- Create Job Application --------- */

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { profileId } = await params;
    const profile = await findProfile(profileId);
    if (!profile) return jsonError("Profile not found", 404);

    const parsed = await parseBody(req, jobCreateSchema);
    if ("error" in parsed) return parsed.error;
    const { jobDescription, url, status, notes } = parsed.data;
    let company = parsed.data.company ?? "";
    let role = parsed.data.role ?? "";

    if (!company) company = urlHost(url) ?? "Unknown company";
    if (!role) role = "Untitled role";

    // Always clone the Base CV so every job position starts with its own independent copy.
    const tweakedCvJson: string | null = profile.parsedProfileJson || null;

    const job = await createJob({
      userProfileId: profileId,
      company,
      role,
      jobDescription,
      url,
      status,
      notes,
      tweakedCvJson,
    });

    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    return serverError("Create Job Error:", error);
  }
}
