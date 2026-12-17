import type { ActiveContext } from "@/lib/types";
import { atomicWriteJson, ensureDataDirs, getContextFilePath, readJsonSafe } from "./fsUtils";

/* --------- Active UI Context Sync --------- */

export async function getActiveContext(): Promise<ActiveContext | null> {
  await ensureDataDirs();
  return readJsonSafe<ActiveContext>(getContextFilePath());
}

export async function setActiveContext(
  ctx: Omit<ActiveContext, "updatedAt">,
): Promise<ActiveContext> {
  await ensureDataDirs();
  const payload: ActiveContext = {
    ...ctx,
    updatedAt: new Date().toISOString(),
  };
  await atomicWriteJson(getContextFilePath(), payload);
  return payload;
}

export async function clearContextForDeleted(target: {
  profileId?: string;
  jobId?: string;
}): Promise<void> {
  const current = await getActiveContext();
  if (!current) return;
  const profileMatch = target.profileId && current.profileId === target.profileId;
  const jobMatch = target.jobId && current.jobId === target.jobId;
  if (!profileMatch && !jobMatch) return;

  await setActiveContext({
    route: current.route,
    profileId: profileMatch ? null : current.profileId,
    profileName: profileMatch ? null : current.profileName,
    jobId: profileMatch || jobMatch ? null : current.jobId,
    jobRole: profileMatch || jobMatch ? null : current.jobRole,
    jobCompany: profileMatch || jobMatch ? null : current.jobCompany,
  });
}
