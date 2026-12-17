import { NextResponse } from "next/server";
import { listAllJobsWithProfile } from "@/lib/store";
import { serverError } from "@/app/api/profiles/_lib";

/* --------- Route Config & Types --------- */

export const dynamic = "force-dynamic";

interface ApplicationListItem {
  id: string;
  userProfileId: string;
  profileName: string;
  company: string;
  role: string;
  status: string;
  appliedAt: string;
  updatedAt: string;
  url: string | null;
  notes: string | null;
  hasTailoredCv: boolean;
}

/* --------- List All Job Applications --------- */

export async function GET() {
  try {
    const all = await listAllJobsWithProfile();
    const applications: ApplicationListItem[] = [];

    for (let i = 0; i < all.length; i += 1) {
      const job = all[i];
      applications.push({
        id: job.id,
        userProfileId: job.userProfileId,
        profileName: job.profileName,
        company: job.company,
        role: job.role,
        status: job.status,
        appliedAt: job.appliedAt,
        updatedAt: job.updatedAt,
        url: job.url,
        notes: job.notes,
        hasTailoredCv: Boolean(job.tweakedCvJson),
      });
    }

    return NextResponse.json({ success: true, applications });
  } catch (error: unknown) {
    return serverError("Fetch Applications Error:", error);
  }
}
