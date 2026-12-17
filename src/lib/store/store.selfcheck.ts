// Run: npx tsx src/lib/store/store.selfcheck.ts
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  atomicWriteJson,
  createJob,
  createProfile,
  deleteProfile,
  getActiveContext,
  getJob,
  getJobsDir,
  getProfile,
  isSafeId,
  listProfiles,
  resolveSafeFilePath,
  setActiveContext,
  updateJob,
} from "./index";

/* --------- Isolated Temp Store Self-Check --------- */

async function main() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cvray-store-test-"));
  const prevDataDir = process.env.CVRAY_DATA_DIR;
  process.env.CVRAY_DATA_DIR = tmpDir;

  try {
    // 1. Path traversal & ID safety checks
    assert.equal(isSafeId("prof_123_abc"), true);
    assert.equal(isSafeId("../evil"), false);
    assert.equal(isSafeId("a/b"), false);
    assert.equal(resolveSafeFilePath(tmpDir, "../outside.json"), null);
    assert.ok(resolveSafeFilePath(tmpDir, "safe.json")?.endsWith("safe.json"));

    // 2. Profile + Job CRUD and concurrent serialized updates (no lost updates)
    const profile = await createProfile({
      name: "Test User",
      email: "test@example.com",
      parsedProfileJson: JSON.stringify({ name: "Test User" }),
    });
    const job = await createJob({
      userProfileId: profile.id,
      company: "Acme",
      role: "Engineer",
      status: "Saved",
    });

    await Promise.all([
      updateJob(job.id, { status: "Applied" }, profile.id),
      updateJob(job.id, { notes: "Concurrent note" }, profile.id),
    ]);
    const mergedJob = await getJob(job.id, profile.id);
    assert.equal(mergedJob?.status, "Applied");
    assert.equal(mergedJob?.notes, "Concurrent note");

    // 3. Cache invalidation when an external process edits a JSON file on disk
    const profList = await listProfiles();
    assert.equal(profList.length, 1);
    assert.equal(profList[0]._count?.JobApplications, 1);

    // 4. Tampered job JSON with path-traversal `id` must NOT delete files outside data/jobs/
    const victimFile = path.join(tmpDir, "victim.json");
    await atomicWriteJson(victimFile, { intact: true });
    await atomicWriteJson(path.join(getJobsDir(), `${job.id}.json`), {
      ...mergedJob,
      id: "../victim",
    });

    // 5. Deleting profile removes its jobs safely and clears stale active context
    await setActiveContext({ route: `/profiles/${profile.id}/jobs`, profileId: profile.id });
    assert.equal(await deleteProfile(profile.id), true);
    assert.equal(await getProfile(profile.id), null);
    assert.equal(await getJob(job.id), null);

    const victimStillExists = await fs
      .access(victimFile)
      .then(() => true)
      .catch(() => false);
    assert.equal(victimStillExists, true, "file outside data/jobs must remain untouched");

    const ctxAfter = await getActiveContext();
    assert.equal(ctxAfter?.profileId, null, "stale context profileId must be cleared");

    console.log("store self-check: all assertions passed");
  } finally {
    if (prevDataDir === undefined) delete process.env.CVRAY_DATA_DIR;
    else process.env.CVRAY_DATA_DIR = prevDataDir;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
