import {
  deleteJob,
  duplicateJob,
  getJob,
  getJobWithProfile,
  listAllJobsWithProfile,
} from "@/lib/store";
import {
  die,
  formatShortDate,
  getBoolFlag,
  getStringFlag,
  printJson,
  printTable,
  truncate,
  type ParsedArgs,
} from "../args";
import { jobIdOrContext } from "./contextDefaults";
import { createJobCommand, normalizeStatus, updateJobCommand } from "./jobsWrite";

/* --------- Read & Lifecycle Subcommands --------- */

async function listCommand(args: ParsedArgs): Promise<void> {
  const profileFilter = getStringFlag(args, "profile");
  const statusRaw = getStringFlag(args, "status");
  const statusFilter = statusRaw ? normalizeStatus(statusRaw) : undefined;
  const searchFilter = getStringFlag(args, "search")?.trim().toLowerCase();

  const all = await listAllJobsWithProfile();
  const filtered = [];
  for (let i = 0; i < all.length; i += 1) {
    const job = all[i];
    if (profileFilter && job.userProfileId !== profileFilter) continue;
    if (statusFilter && job.status.toLowerCase() !== statusFilter.toLowerCase()) continue;
    if (searchFilter) {
      const haystack = [
        job.company,
        job.role,
        job.profileName,
        job.notes ?? "",
        job.jobDescription ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(searchFilter)) continue;
    }
    filtered.push(job);
  }

  if (getBoolFlag(args, "json")) {
    printJson(filtered);
    return;
  }

  if (filtered.length === 0) {
    process.stdout.write("No matching job applications found.\n");
    return;
  }

  const rows: string[][] = [];
  for (let i = 0; i < filtered.length; i += 1) {
    const job = filtered[i];
    rows.push([
      job.id,
      truncate(job.company, 22),
      truncate(job.role, 26),
      job.status,
      truncate(job.profileName, 20),
      formatShortDate(job.appliedAt),
    ]);
  }
  printTable(["ID", "Company", "Role", "Status", "Profile", "Date"], rows);
}

async function getCommand(args: ParsedArgs): Promise<void> {
  const jobId = await jobIdOrContext(args, 2, "Usage: cvray job get [jobId] [--json]");

  const jobWithProfile = await getJobWithProfile(jobId);
  const job = jobWithProfile ?? (await getJob(jobId));
  if (!job) die(`Job application not found: ${jobId}`);

  if (getBoolFlag(args, "json")) {
    printJson(jobWithProfile ?? job);
    return;
  }

  const profileLabel = jobWithProfile
    ? `${jobWithProfile.userProfile.name} (${job.userProfileId})`
    : job.userProfileId;

  process.stdout.write(`ID:          ${job.id}\n`);
  process.stdout.write(`Company:     ${job.company}\n`);
  process.stdout.write(`Role:        ${job.role}\n`);
  process.stdout.write(`Status:      ${job.status}\n`);
  process.stdout.write(`Profile:     ${profileLabel}\n`);
  process.stdout.write(`URL:         ${job.url ?? "-"}\n`);
  process.stdout.write(`Applied:     ${job.appliedAt}\n`);
  process.stdout.write(`Updated:     ${job.updatedAt}\n`);
  process.stdout.write(
    `Tailored CV: ${job.tweakedCvJson ? "yes (independent copy)" : "no (inherits base)"}\n`,
  );
  if (job.notes) process.stdout.write(`Notes:       ${job.notes}\n`);
  if (job.jobDescription) {
    process.stdout.write(`\nJob Description:\n${job.jobDescription}\n`);
  }
}

async function duplicateCommand(args: ParsedArgs): Promise<void> {
  const jobId = await jobIdOrContext(args, 2, "Usage: cvray job duplicate [jobId] [--json]");

  const copy = await duplicateJob(jobId);
  if (!copy) die(`Job application not found: ${jobId}`);

  if (getBoolFlag(args, "json")) {
    printJson(copy);
    return;
  }

  process.stdout.write(`Duplicated job -> ${copy.id}: ${copy.role} @ ${copy.company}\n`);
}

async function deleteCommand(args: ParsedArgs): Promise<void> {
  const jobId = args.positionals[2];
  if (!jobId) die("Usage: cvray job delete <jobId> [--json] (explicit id required)");

  const removed = await deleteJob(jobId);
  if (!removed) die(`Job application not found: ${jobId}`);

  if (getBoolFlag(args, "json")) {
    printJson({ deleted: true, id: jobId });
    return;
  }

  process.stdout.write(`Deleted job ${jobId}\n`);
}

/* --------- Dispatcher --------- */

export async function runJobCommand(args: ParsedArgs): Promise<void> {
  const sub = args.positionals[1];
  switch (sub) {
    case "list":
    case "ls":
      return listCommand(args);
    case "get":
    case "show":
      return getCommand(args);
    case "create":
    case "new":
      return createJobCommand(args);
    case "update":
    case "edit":
      return updateJobCommand(args);
    case "duplicate":
    case "dup":
      return duplicateCommand(args);
    case "delete":
    case "rm":
      return deleteCommand(args);
    default:
      die("Unknown job subcommand. Use: list, get, create, update, duplicate, delete.");
  }
}
