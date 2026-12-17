import { parseCv } from "@/lib/cv/mutations";
import { createProfile, updateProfile } from "@/lib/store";
import { profileIdOrContext } from "./contextDefaults";
import {
  die,
  getBoolFlag,
  getStringFlag,
  printJson,
  readTextFile,
  requireStringFlag,
  type ParsedArgs,
} from "../args";

/* --------- Helpers --------- */

function isJsonFilePath(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".json");
}

async function resolveInitialCv(
  name: string,
  email: string | undefined,
  cvFile: string | undefined,
): Promise<{ parsedProfileJson: string; originalCvText: string; resolvedEmail: string | null }> {
  if (!cvFile) {
    const emptyCv = parseCv({ name, email: email ?? "" });
    if (!emptyCv) die("Failed to initialize empty CV structure.");
    return {
      parsedProfileJson: JSON.stringify(emptyCv),
      originalCvText: "",
      resolvedEmail: email ?? null,
    };
  }

  const raw = await readTextFile(cvFile);
  const trimmed = raw.trim();

  if (isJsonFilePath(cvFile)) {
    const parsed = parseCv(trimmed);
    if (!parsed) {
      die(`CV file "${cvFile}" is not valid CVData JSON.`);
    }
    return {
      parsedProfileJson: JSON.stringify(parsed),
      originalCvText: "",
      resolvedEmail: email ?? (parsed.email || null),
    };
  }

  if (trimmed.startsWith("{")) {
    const parsed = parseCv(trimmed);
    if (parsed) {
      return {
        parsedProfileJson: JSON.stringify(parsed),
        originalCvText: "",
        resolvedEmail: email ?? (parsed.email || null),
      };
    }
  }

  const baseCv = parseCv({ name, email: email ?? "" });
  if (!baseCv) die("Failed to initialize base CV structure.");
  return {
    parsedProfileJson: JSON.stringify(baseCv),
    originalCvText: raw,
    resolvedEmail: email ?? null,
  };
}

/* --------- Create & Update Profile Commands --------- */

export async function createProfileCommand(args: ParsedArgs): Promise<void> {
  const name = requireStringFlag(args, "name", "Usage: cvray profile create --name <name> [...]");
  const description = getStringFlag(args, "description");
  const email = getStringFlag(args, "email");
  const cvFile = getStringFlag(args, "cv-file");

  const { parsedProfileJson, originalCvText, resolvedEmail } = await resolveInitialCv(
    name,
    email,
    cvFile,
  );

  const created = await createProfile({
    name,
    description: description ?? null,
    email: resolvedEmail,
    originalCvText,
    parsedProfileJson,
  });

  if (getBoolFlag(args, "json")) {
    printJson(created);
    return;
  }

  process.stdout.write(`Created profile ${created.id} (${created.name})\n`);
  if (originalCvText) {
    process.stdout.write(
      `Stored raw CV text (${originalCvText.length} chars). Run \`cvray cv set --profile ${created.id} --file <cv.json>\` after structuring.\n`,
    );
  }
}

export async function updateProfileCommand(args: ParsedArgs): Promise<void> {
  const id = await profileIdOrContext(
    args,
    2,
    "Usage: cvray profile update [id] [--name ...] [--email ...]",
  );

  const name = getStringFlag(args, "name");
  const description = getStringFlag(args, "description");
  const email = getStringFlag(args, "email");

  if (name === undefined && description === undefined && email === undefined) {
    die("Provide at least one field to update: --name, --description, or --email.");
  }

  const updated = await updateProfile(id, { name, description, email });
  if (!updated) die(`Profile not found: ${id}`);

  if (getBoolFlag(args, "json")) {
    printJson(updated);
    return;
  }

  process.stdout.write(`Updated profile ${updated.id} (${updated.name})\n`);
}
