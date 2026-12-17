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
