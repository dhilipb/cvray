import path from "path";
import type { JobWithProfileSummary, StoredJob, StoredProfile } from "@/lib/types";
import { clearContextForDeleted } from "./context";
import {
  atomicWriteJson,
  deleteFileIfExists,
  ensureDataDirs,
  generateId,
  getJobsDir,
  getProfilesDir,
  isSafeId,
  listJsonFiles,
  readJsonSafe,
  withFileLock,
} from "./fsUtils";
import { getProfile } from "./profiles";

/* --------- Types --------- */

export interface CreateJobInput {
  userProfileId: string;
  company: string;
  role: string;
  status?: string;
  url?: string | null;
  jobDescription?: string | null;
  tweakedCvJson?: string | null;
  notes?: string | null;
}

export interface UpdateJobInput {
  company?: string;
  role?: string;
  status?: string;
  url?: string | null;
  jobDescription?: string | null;
  tweakedCvJson?: string | null;
  notes?: string | null;
}

export interface StoredJobWithProfile extends StoredJob {
  userProfile: {
    id: string;
    name: string;
    parsedProfileJson: string;
  };
}

/* --------- Helpers --------- */

function jobFilePath(id: string): string {
  return path.join(getJobsDir(), `${id}.json`);
}

/* --------- Job Store Operations --------- */

export async function listJobs(profileId?: string): Promise<StoredJob[]> {
  await ensureDataDirs();
  const all = await listJsonFiles<StoredJob>(getJobsDir());
  const filtered: StoredJob[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const item = all[i];
    if (!profileId || item.userProfileId === profileId) {
      filtered.push(item);
    }
  }
  filtered.sort((a, b) => (b.appliedAt || "").localeCompare(a.appliedAt || ""));
  return filtered;
}

export async function listAllJobsWithProfile(): Promise<JobWithProfileSummary[]> {
  await ensureDataDirs();
  const [jobs, profiles] = await Promise.all([
    listJsonFiles<StoredJob>(getJobsDir()),
    listJsonFiles<StoredProfile>(getProfilesDir()),
  ]);

  const profileNames = new Map<string, string>();
  for (let i = 0; i < profiles.length; i += 1) {
    profileNames.set(profiles[i].id, profiles[i].name);
  }

  jobs.sort((a, b) => (b.appliedAt || "").localeCompare(a.appliedAt || ""));

  const result: JobWithProfileSummary[] = [];
  for (let i = 0; i < jobs.length; i += 1) {
    const job = jobs[i];
    result.push({
      ...job,
      profileName: profileNames.get(job.userProfileId) ?? "Unknown Profile",
    });
  }
  return result;
}

export async function getJob(jobId: string, profileId?: string): Promise<StoredJob | null> {
  if (!isSafeId(jobId)) return null;
  await ensureDataDirs();
  const job = await readJsonSafe<StoredJob>(jobFilePath(jobId));
  if (!job) return null;
  if (profileId && job.userProfileId !== profileId) return null;
  return job;
}

export async function getJobWithProfile(
  jobId: string,
  profileId?: string,
): Promise<StoredJobWithProfile | null> {
  const job = await getJob(jobId, profileId);
  if (!job) return null;
  const profile = await getProfile(job.userProfileId);
  if (!profile) return null;
  return {
    ...job,
    userProfile: {
      id: profile.id,
      name: profile.name,
      parsedProfileJson: profile.parsedProfileJson,
    },
  };
}

export async function createJob(input: CreateJobInput): Promise<StoredJob> {
  if (!isSafeId(input.userProfileId)) {
    throw new Error(`Invalid profile ID: ${input.userProfileId}`);
  }
  await ensureDataDirs();
  const now = new Date().toISOString();
  const record: StoredJob = {
    id: generateId("job"),
    userProfileId: input.userProfileId,
    company: input.company,
    role: input.role,
    status: input.status ?? "Saved",
    appliedAt: now,
    updatedAt: now,
    url: input.url ?? null,
    jobDescription: input.jobDescription ?? null,
    tweakedCvJson: input.tweakedCvJson ?? null,
    notes: input.notes ?? null,
  };
  await atomicWriteJson(jobFilePath(record.id), record);
  return record;
}

export async function updateJob(
  jobId: string,
  patch: UpdateJobInput,
  profileId?: string,
): Promise<StoredJob | null> {
  if (!isSafeId(jobId)) return null;
  return withFileLock(`job:${jobId}`, async () => {
    const existing = await getJob(jobId, profileId);
    if (!existing) return null;

    const updated: StoredJob = {
      ...existing,
      company: patch.company !== undefined ? patch.company : existing.company,
      role: patch.role !== undefined ? patch.role : existing.role,
      status: patch.status !== undefined ? patch.status : existing.status,
      url: patch.url !== undefined ? patch.url : existing.url,
      jobDescription:
        patch.jobDescription !== undefined ? patch.jobDescription : existing.jobDescription,
      tweakedCvJson:
        patch.tweakedCvJson !== undefined ? patch.tweakedCvJson : existing.tweakedCvJson,
      notes: patch.notes !== undefined ? patch.notes : existing.notes,
      updatedAt: new Date().toISOString(),
    };

    await atomicWriteJson(jobFilePath(jobId), updated);
    return updated;
  });
}

export async function duplicateJob(jobId: string, profileId?: string): Promise<StoredJob | null> {
  const source = await getJob(jobId, profileId);
  if (!source) return null;

  return createJob({
    userProfileId: source.userProfileId,
    company: source.company,
    role: `${source.role} (copy)`.slice(0, 200),
    status: source.status,
    url: source.url,
    jobDescription: source.jobDescription,
    tweakedCvJson: source.tweakedCvJson,
    notes: source.notes,
  });
}

export async function deleteJob(jobId: string, profileId?: string): Promise<boolean> {
  if (!isSafeId(jobId)) return false;
  return withFileLock(`job:${jobId}`, async () => {
    const existing = await getJob(jobId, profileId);
    if (!existing) return false;
    const removed = await deleteFileIfExists(jobFilePath(jobId));
    if (removed) await clearContextForDeleted({ jobId });
    return removed;
  });
}
