import { parseCv } from "@/lib/cv/mutations";
import {
  getActiveContext,
  getJobWithProfile,
  getProfile,
  updateJob,
  updateProfile,
} from "@/lib/store";
import type { CVData } from "@/lib/types";
import { die, getStringFlag, type ParsedArgs } from "../args";

/* --------- Types --------- */

export interface ResolvedCvTarget {
  kind: "profile" | "job";
  id: string;
  label: string;
  cv: CVData;
  save: (next: CVData) => Promise<void>;
}

/* --------- Target Resolution --------- */

export async function resolveCvTarget(args: ParsedArgs): Promise<ResolvedCvTarget> {
  const profileFlag = getStringFlag(args, "profile");
  const jobFlag = getStringFlag(args, "job");

  if (profileFlag && jobFlag) {
    die("Specify either --profile <profileId> or --job <jobId>, not both.");
  }

  let kind: "profile" | "job" | null = null;
  let id: string | null = null;

  if (jobFlag) {
    kind = "job";
    id = jobFlag;
  } else if (profileFlag) {
    kind = "profile";
    id = profileFlag;
  } else {
    const ctx = await getActiveContext();
    if (ctx?.jobId) {
      kind = "job";
      id = ctx.jobId;
    } else if (ctx?.profileId) {
      kind = "profile";
      id = ctx.profileId;
    }
  }

  if (!kind || !id) {
    die("No --profile or --job specified and no active UI context found.");
  }

  if (kind === "job") {
    const job = await getJobWithProfile(id);
    if (!job) die(`Job application not found: ${id}`);

    const raw = job.tweakedCvJson ?? job.userProfile.parsedProfileJson;
    const cv = parseCv(raw);
    if (!cv) die(`Stored CV JSON for job ${id} is invalid.`);

    return {
      kind: "job",
      id: job.id,
      label: `job ${job.id} (${job.role} @ ${job.company})`,
      cv,
      save: async (next: CVData) => {
        const updated = await updateJob(job.id, { tweakedCvJson: JSON.stringify(next) });
        if (!updated) die(`Failed to save: job ${job.id} no longer exists.`);
      },
    };
  }

  const profile = await getProfile(id);
  if (!profile) die(`Profile not found: ${id}`);

  const cv = parseCv(profile.parsedProfileJson);
  if (!cv) die(`Stored Base CV JSON for profile ${id} is invalid.`);

  return {
    kind: "profile",
    id: profile.id,
    label: `profile ${profile.id} (${profile.name})`,
    cv,
    save: async (next: CVData) => {
      const updated = await updateProfile(profile.id, {
        email: next.email?.trim() || null,
        parsedProfileJson: JSON.stringify(next),
      });
      if (!updated) die(`Failed to save: profile ${profile.id} no longer exists.`);
    },
  };
}

export async function resolveJobId(args: ParsedArgs): Promise<string> {
  const jobFlag = getStringFlag(args, "job");
  if (jobFlag) return jobFlag;

  const ctx = await getActiveContext();
  if (ctx?.jobId) return ctx.jobId;

  die("Missing --job <jobId> and no active job in UI context.");
}
