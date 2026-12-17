import { parseCv } from "@/lib/cv/mutations";
import { deleteProfile, getProfile, listJobs, listProfiles } from "@/lib/store";
import {
  die,
  formatShortDate,
  getBoolFlag,
  printJson,
  printTable,
  truncate,
  type ParsedArgs,
} from "../args";
import { profileIdOrContext } from "./contextDefaults";
import { createProfileCommand, updateProfileCommand } from "./profilesWrite";

/* --------- Read & Delete Subcommands --------- */

async function listCommand(args: ParsedArgs): Promise<void> {
  const asJson = getBoolFlag(args, "json");
  const profiles = await listProfiles();

  if (asJson) {
    printJson(profiles);
    return;
  }

  if (profiles.length === 0) {
    process.stdout.write(
      'No profiles found. Create one with `cvray profile create --name "..."`.\n',
    );
    return;
  }

  const rows: string[][] = [];
  for (let i = 0; i < profiles.length; i += 1) {
    const p = profiles[i];
    rows.push([
      p.id,
      truncate(p.name, 28),
      truncate(p.email ?? "-", 28),
      String(p._count?.JobApplications ?? 0),
      formatShortDate(p.updatedAt),
    ]);
  }
  printTable(["ID", "Name", "Email", "Jobs", "Updated"], rows);
}

async function getCommand(args: ParsedArgs): Promise<void> {
  const id = await profileIdOrContext(args, 2, "Usage: cvray profile get [id] [--json]");

  const profile = await getProfile(id);
  if (!profile) die(`Profile not found: ${id}`);

  const jobs = await listJobs(id);
  const cv = parseCv(profile.parsedProfileJson);

  if (getBoolFlag(args, "json")) {
    printJson({ ...profile, cv, jobCount: jobs.length });
    return;
  }

  process.stdout.write(`ID:          ${profile.id}\n`);
  process.stdout.write(`Name:        ${profile.name}\n`);
  process.stdout.write(`Description: ${profile.description ?? "-"}\n`);
  process.stdout.write(`Email:       ${profile.email ?? "-"}\n`);
  process.stdout.write(`Jobs:        ${jobs.length}\n`);
  process.stdout.write(`Updated:     ${profile.updatedAt}\n`);
  if (cv) {
    process.stdout.write(
      `Base CV:     ${cv.name || "(unnamed)"} — ${cv.title || "(no title)"} (${cv.experience.length} roles, ${cv.skills.length} skill groups)\n`,
    );
  }
  if (profile.originalCvText) {
    process.stdout.write(`Raw CV Text: ${profile.originalCvText.length} chars stored\n`);
  }
}

async function deleteCommand(args: ParsedArgs): Promise<void> {
  const id = args.positionals[2];
  if (!id) die("Usage: cvray profile delete <id> [--json]");

  const deleted = await deleteProfile(id);
  if (!deleted) die(`Profile not found: ${id}`);

  if (getBoolFlag(args, "json")) {
    printJson({ deleted: true, id });
    return;
  }

  process.stdout.write(`Deleted profile ${id}\n`);
}

/* --------- Dispatcher --------- */

export async function runProfileCommand(args: ParsedArgs): Promise<void> {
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
      return createProfileCommand(args);
    case "update":
    case "edit":
      return updateProfileCommand(args);
    case "delete":
    case "rm":
      return deleteCommand(args);
    default:
      die("Unknown profile subcommand. Use: list, get, create, update, delete.");
  }
}
