import { createJob, getProfile, updateJob } from "@/lib/store";
import { profileIdOrContext, jobIdOrContext } from "./contextDefaults";
import {
  die,
  getBoolFlag,
  getStringFlag,
  printJson,
  readStdin,
  readTextFile,
  requireStringFlag,
  type ParsedArgs,
} from "../args";

/* --------- Constants & Helpers --------- */

const VALID_STATUSES = ["Saved", "Applied", "Interviewing", "Offer", "Rejected"] as const;

function sanitizeJobUrl(raw: string | undefined): string | null | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      die(`Invalid URL "${trimmed}". Only http:// and https:// URLs are allowed.`);
    }
    return trimmed.slice(0, 2000);
  } catch {
    die(`Invalid URL "${trimmed}". Provide a full http:// or https:// URL.`);
  }
}

export function normalizeStatus(input: string): string {
  const lower = input.trim().toLowerCase();
  for (let i = 0; i < VALID_STATUSES.length; i += 1) {
    if (VALID_STATUSES[i].toLowerCase() === lower) {
      return VALID_STATUSES[i];
    }
  }
  die(`Invalid status "${input}". Valid statuses: ${VALID_STATUSES.join(", ")}.`);
}

async function resolveJobDescription(args: ParsedArgs): Promise<string | undefined> {
  const jdText = getStringFlag(args, "jd");
  const jdFile = getStringFlag(args, "jd-file");
  if (getBoolFlag(args, "stdin")) {
    if (jdText !== undefined || jdFile !== undefined)
      die("Use only one of --jd, --jd-file, --stdin.");
    return readStdin();
  }
  if (jdText !== undefined && jdFile !== undefined) {
    die("Specify either --jd or --jd-file, not both.");
  }
  if (jdFile !== undefined) {
    return readTextFile(jdFile);
  }
  return jdText;
}

/* --------- Create & Update Job Commands --------- */

export async function createJobCommand(args: ParsedArgs): Promise<void> {
  const profileId = await profileIdOrContext(args, 99, "Missing required --profile <profileId>");
  const company = requireStringFlag(args, "company", "Missing required --company <name>");
  const role = requireStringFlag(args, "role", "Missing required --role <title>");
  const statusRaw = getStringFlag(args, "status");
  const status = statusRaw ? normalizeStatus(statusRaw) : "Saved";
  const url = sanitizeJobUrl(getStringFlag(args, "url"));
  const notes = getStringFlag(args, "notes");
  const jobDescription = await resolveJobDescription(args);

  const profile = await getProfile(profileId);
  if (!profile) die(`Profile not found: ${profileId}`);

  // Snapshot the profile's Base CV so every job starts with its own independent editable copy.
  const created = await createJob({
    userProfileId: profile.id,
    company,
    role,
    status,
    url: url ?? null,
    jobDescription: jobDescription ?? null,
    tweakedCvJson: profile.parsedProfileJson,
    notes: notes ?? null,
  });

  if (getBoolFlag(args, "json")) {
    printJson(created);
    return;
  }

  process.stdout.write(
    `Created job ${created.id}: ${created.role} @ ${created.company} [${created.status}]\n`,
  );
}

export async function updateJobCommand(args: ParsedArgs): Promise<void> {
  const jobId = await jobIdOrContext(
    args,
    2,
    "Usage: cvray job update [jobId] [--company ...] [--status ...]",
  );

  const company = getStringFlag(args, "company");
  const role = getStringFlag(args, "role");
  const statusRaw = getStringFlag(args, "status");
  const status = statusRaw !== undefined ? normalizeStatus(statusRaw) : undefined;
  const url = sanitizeJobUrl(getStringFlag(args, "url"));
  const notesRaw = getStringFlag(args, "notes");
  const notes = notesRaw === undefined ? undefined : notesRaw.trim() || null;
  const jobDescription = await resolveJobDescription(args);

  if (
    company === undefined &&
    role === undefined &&
    status === undefined &&
    url === undefined &&
    notes === undefined &&
    jobDescription === undefined
  ) {
    die(
      "Provide at least one field: --company, --role, --status, --url, --jd, --jd-file, --notes.",
    );
  }

  const updated = await updateJob(jobId, { company, role, status, url, jobDescription, notes });
  if (!updated) die(`Job application not found: ${jobId}`);

  if (getBoolFlag(args, "json")) {
    printJson(updated);
    return;
  }

  process.stdout.write(
    `Updated job ${updated.id}: ${updated.role} @ ${updated.company} [${updated.status}]\n`,
  );
}
