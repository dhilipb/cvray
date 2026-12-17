import {
  getActiveContext,
  getDataDir,
  getJobsDir,
  getProfilesDir,
  listJsonFiles,
  seedSampleWorkspace,
} from "@/lib/store";
import type { StoredJob, StoredProfile } from "@/lib/types";
import { describePage } from "./pageInfo";
import {
  formatShortDate,
  getBoolFlag,
  printJson,
  printTable,
  truncate,
  type ParsedArgs,
} from "../args";

/* --------- Status Command --------- */

export async function runStatus(args: ParsedArgs): Promise<void> {
  const asJson = getBoolFlag(args, "json");
  const [profiles, rawJobs, activeContext] = await Promise.all([
    listJsonFiles<StoredProfile>(getProfilesDir()),
    listJsonFiles<StoredJob>(getJobsDir()),
    getActiveContext(),
  ]);

  const profileNames = new Map<string, string>();
  for (let i = 0; i < profiles.length; i += 1) {
    profileNames.set(profiles[i].id, profiles[i].name);
  }
  rawJobs.sort((a, b) => (b.appliedAt || "").localeCompare(a.appliedAt || ""));

  const statusCounts = Object.create(null) as Record<string, number>;
  for (let i = 0; i < rawJobs.length; i += 1) {
    const st = rawJobs[i].status || "Unknown";
    statusCounts[st] = (statusCounts[st] ?? 0) + 1;
  }

  const recentLimit = Math.min(5, rawJobs.length);
  const recentApplications = [];
  for (let i = 0; i < recentLimit; i += 1) {
    const job = rawJobs[i];
    recentApplications.push({
      id: job.id,
      company: job.company,
      role: job.role,
      status: job.status,
      profileId: job.userProfileId,
      profileName: profileNames.get(job.userProfileId) ?? "Unknown Profile",
      appliedAt: job.appliedAt,
    });
  }

  const summary = {
    dataDir: getDataDir(),
    profileCount: profiles.length,
    jobCount: rawJobs.length,
    statusCounts: { ...statusCounts },
    activeContext,
    recentApplications,
  };

  if (asJson) {
    printJson(summary);
    return;
  }

  process.stdout.write(`CVRay Workspace Status\n`);
  process.stdout.write(`Data dir:     ${summary.dataDir}\n`);
  process.stdout.write(`Profiles:     ${summary.profileCount}\n`);
  process.stdout.write(`Applications: ${summary.jobCount}\n`);

  const statusKeys = Object.keys(statusCounts);
  if (statusKeys.length > 0) {
    const parts: string[] = [];
    for (let i = 0; i < statusKeys.length; i += 1) {
      const key = statusKeys[i];
      parts.push(`${key}: ${statusCounts[key]}`);
    }
    process.stdout.write(`By status:    ${parts.join(", ")}\n`);
  }

  if (activeContext) {
    const targetParts: string[] = [activeContext.route];
    if (activeContext.profileId) {
      targetParts.push(
        `profile=${activeContext.profileName ?? activeContext.profileId} (${activeContext.profileId})`,
      );
    }
    if (activeContext.jobId) {
      const label =
        activeContext.jobRole && activeContext.jobCompany
          ? `${activeContext.jobRole} @ ${activeContext.jobCompany}`
          : activeContext.jobId;
      targetParts.push(`job=${label} (${activeContext.jobId})`);
    }
    process.stdout.write(`Active UI:    ${targetParts.join(" | ")}\n`);
  } else {
    process.stdout.write(`Active UI:    none\n`);
  }

  if (recentApplications.length > 0) {
    process.stdout.write(`\nRecent Applications:\n`);
    const rows: string[][] = [];
    for (let i = 0; i < recentApplications.length; i += 1) {
      const app = recentApplications[i];
      rows.push([
        app.id,
        truncate(app.company, 22),
        truncate(app.role, 26),
        app.status,
        truncate(app.profileName, 20),
        formatShortDate(app.appliedAt),
      ]);
    }
    printTable(["ID", "Company", "Role", "Status", "Profile", "Date"], rows);
  }
}

/* --------- Context Command --------- */

export async function runContext(args: ParsedArgs): Promise<void> {
  const asJson = getBoolFlag(args, "json");
  const ctx = await getActiveContext();
  const info = describePage(ctx);

  if (asJson) {
    printJson({ ...ctx, ...info });
    return;
  }

  if (!ctx) {
    process.stdout.write(`${info.description}\n`);
    return;
  }

  process.stdout.write(`Page:    ${info.page} — ${info.description}\n`);
  process.stdout.write(`Route:   ${ctx.route}\n`);
  if (ctx.profileId) {
    process.stdout.write(
      `Profile: ${ctx.profileName ? `${ctx.profileName} (${ctx.profileId})` : ctx.profileId}\n`,
    );
  }
  if (ctx.jobId) {
    const desc =
      ctx.jobRole && ctx.jobCompany
        ? `${ctx.jobRole} @ ${ctx.jobCompany} (${ctx.jobId})`
        : ctx.jobId;
    process.stdout.write(`Job:     ${desc}\n`);
  }
  process.stdout.write(`Updated: ${ctx.updatedAt}\n`);
  process.stdout.write(`\nUseful here (omit ids to target the page above):\n`);
  for (let i = 0; i < info.hints.length; i += 1) {
    process.stdout.write(`  ${info.hints[i]}\n`);
  }
}

/* --------- Seed Command --------- */

export async function runSeed(args: ParsedArgs): Promise<void> {
  const asJson = getBoolFlag(args, "json");
  const seeded = await seedSampleWorkspace();

  if (asJson) {
    printJson(seeded);
    return;
  }

  process.stdout.write(`Seeded sample workspace:\n`);
  process.stdout.write(`  Profile: ${seeded.profile.name} (${seeded.profile.id})\n`);
  process.stdout.write(
    `  Job:     ${seeded.job.role} @ ${seeded.job.company} (${seeded.job.id})\n`,
  );
}
