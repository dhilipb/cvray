import path from "path";
import type { Profile, StoredJob, StoredProfile } from "@/lib/types";
import { clearContextForDeleted } from "./context";
import {
  atomicWriteJson,
  deleteFileIfExists,
  ensureDataDirs,
  generateId,
  getJobsDir,
  getProfilesDir,
  isSafeId,
  listJsonEntries,
  listJsonFiles,
  readJsonSafe,
  resolveSafeFilePath,
  withFileLock,
} from "./fsUtils";

/* --------- Types --------- */

export interface CreateProfileInput {
  name: string;
  description?: string | null;
  email?: string | null;
  originalCvText?: string;
  parsedProfileJson: string;
}

export interface UpdateProfileInput {
  name?: string;
  description?: string | null;
  email?: string | null;
  parsedProfileJson?: string;
}

/* --------- Helpers --------- */

function profileFilePath(id: string): string {
  return path.join(getProfilesDir(), `${id}.json`);
}

function toPublicProfile(p: StoredProfile, jobCount?: number): Profile {
  const base: Profile = {
    id: p.id,
    name: p.name,
    description: p.description,
    email: p.email,
    parsedProfileJson: p.parsedProfileJson,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
  if (jobCount !== undefined) {
    base._count = { JobApplications: jobCount };
  }
  return base;
}

/* --------- Profile Store Operations --------- */

export async function listProfiles(): Promise<Profile[]> {
  await ensureDataDirs();
  const [profiles, jobs] = await Promise.all([
    listJsonFiles<StoredProfile>(getProfilesDir()),
    listJsonFiles<StoredJob>(getJobsDir()),
  ]);

  const counts = new Map<string, number>();
  for (let i = 0; i < jobs.length; i += 1) {
    const pid = jobs[i].userProfileId;
    counts.set(pid, (counts.get(pid) ?? 0) + 1);
  }

  profiles.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));

  const result: Profile[] = [];
  for (let i = 0; i < profiles.length; i += 1) {
    const p = profiles[i];
    result.push(toPublicProfile(p, counts.get(p.id) ?? 0));
  }
  return result;
}

export async function getProfile(id: string): Promise<StoredProfile | null> {
  if (!isSafeId(id)) return null;
  await ensureDataDirs();
  return readJsonSafe<StoredProfile>(profileFilePath(id));
}

export async function createProfile(input: CreateProfileInput): Promise<StoredProfile> {
  await ensureDataDirs();
  const now = new Date().toISOString();
  const record: StoredProfile = {
    id: generateId("prof"),
    name: input.name.trim() || "New Profile",
    description: input.description ?? null,
    email: input.email ?? null,
    originalCvText: input.originalCvText ?? "",
    parsedProfileJson: input.parsedProfileJson,
    createdAt: now,
    updatedAt: now,
  };
  await atomicWriteJson(profileFilePath(record.id), record);
  return record;
}

export async function updateProfile(
  id: string,
  patch: UpdateProfileInput,
): Promise<StoredProfile | null> {
  if (!isSafeId(id)) return null;
  return withFileLock(`profile:${id}`, async () => {
    const existing = await getProfile(id);
    if (!existing) return null;

    const updated: StoredProfile = {
      ...existing,
      name: patch.name !== undefined ? patch.name : existing.name,
      description: patch.description !== undefined ? patch.description : existing.description,
      email: patch.email !== undefined ? patch.email : existing.email,
      parsedProfileJson:
        patch.parsedProfileJson !== undefined
          ? patch.parsedProfileJson
          : existing.parsedProfileJson,
      updatedAt: new Date().toISOString(),
    };

    await atomicWriteJson(profileFilePath(id), updated);
    return updated;
  });
}

export async function deleteProfile(id: string): Promise<boolean> {
  if (!isSafeId(id)) return false;
  return withFileLock(`profile:${id}`, async () => {
    await ensureDataDirs();
    const removed = await deleteFileIfExists(profileFilePath(id));
    if (!removed) return false;

    const jobsDir = getJobsDir();
    const entries = await listJsonEntries<StoredJob>(jobsDir);
    for (let i = 0; i < entries.length; i += 1) {
      if (entries[i].data.userProfileId === id) {
        // Delete by verified directory entry name, never trusting untrusted JSON `id` fields.
        const safePath = resolveSafeFilePath(jobsDir, entries[i].fileName);
        if (safePath) await deleteFileIfExists(safePath);
      }
    }
    await clearContextForDeleted({ profileId: id });
    return true;
  });
}
