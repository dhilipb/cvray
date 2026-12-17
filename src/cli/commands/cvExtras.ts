import { COLOR_THEMES } from "@/components/cv/templates/themes";
import { computeAtsMatch } from "@/lib/cv/ats";
import { applyCvMutation, parseCv } from "@/lib/cv/mutations";
import { getJobWithProfile, updateJob } from "@/lib/store";
import {
  die,
  getBoolFlag,
  getStringFlag,
  printJson,
  readStdin,
  readTextFile,
  type ParsedArgs,
} from "../args";
import { resolveCvTarget, resolveJobId } from "./cvTarget";

/* --------- Constants --------- */

const VALID_TEMPLATES = ["modern", "minimalist", "professional", "creative"] as const;

function getValidThemes(): string[] {
  return Object.keys(COLOR_THEMES);
}

/* --------- ATS Match Command --------- */

export async function atsCommand(args: ParsedArgs): Promise<void> {
  const jobId = await resolveJobId(args);
  const job = await getJobWithProfile(jobId);
  if (!job) die(`Job application not found: ${jobId}`);
  if (!job.jobDescription || !job.jobDescription.trim()) {
    die(
      `Job ${jobId} has no jobDescription set. Update it with \`cvray job update ${jobId} --jd-file ...\`.`,
    );
  }

  const cv = parseCv(job.tweakedCvJson ?? job.userProfile.parsedProfileJson);
  if (!cv) die(`CV data for job ${jobId} is invalid.`);

  const result = computeAtsMatch(cv, job.jobDescription);
  if (getBoolFlag(args, "json")) {
    printJson({ jobId: job.id, company: job.company, role: job.role, ...result });
    return;
  }

  process.stdout.write(`ATS Match for ${job.role} @ ${job.company} (${job.id})\n`);
  process.stdout.write(`Score:   ${result.score}%\n`);
  process.stdout.write(
    `Matched (${result.matched.length}): ${result.matched.join(", ") || "none"}\n`,
  );
  process.stdout.write(
    `Missing (${result.missing.length}): ${result.missing.join(", ") || "none"}\n`,
  );
}

/* --------- Cover Letter Command --------- */

export async function coverLetterCommand(args: ParsedArgs): Promise<void> {
  const target = await resolveCvTarget(args);
  const setText = getStringFlag(args, "set");
  const filePath = getStringFlag(args, "file");
  const useStdin = getBoolFlag(args, "stdin");

  const modeCount = (setText !== undefined ? 1 : 0) + (filePath ? 1 : 0) + (useStdin ? 1 : 0);
  if (modeCount > 1) die("Specify only one of --set, --file, or --stdin.");

  if (modeCount === 0) {
    if (getBoolFlag(args, "json")) {
      printJson({ kind: target.kind, id: target.id, coverLetter: target.cv.coverLetter ?? "" });
      return;
    }
    process.stdout.write(`${target.cv.coverLetter ?? ""}\n`);
    return;
  }

  const content = filePath
    ? await readTextFile(filePath)
    : useStdin
      ? await readStdin()
      : (setText ?? "");
  const updated = parseCv(applyCvMutation(target.cv, "updateCoverLetter", { content }));
  if (!updated) die("Failed to validate updated cover letter.");
  await target.save(updated);

  if (getBoolFlag(args, "json")) {
    printJson({
      updated: true,
      kind: target.kind,
      id: target.id,
      coverLetter: updated.coverLetter ?? "",
    });
    return;
  }
  process.stdout.write(`Updated cover letter (${content.length} chars) for ${target.label}\n`);
}

/* --------- Template & Theme Command --------- */

export async function templateCommand(args: ParsedArgs): Promise<void> {
  const target = await resolveCvTarget(args);
  const templateId = getStringFlag(args, "template");
  const themeId = getStringFlag(args, "theme");
  const validThemes = getValidThemes();

  if (!templateId && !themeId) {
    const info = {
      kind: target.kind,
      id: target.id,
      templateId: target.cv.templateId ?? "modern",
      themeId: target.cv.themeId ?? "emerald",
      validTemplates: [...VALID_TEMPLATES],
      validThemes,
    };
    if (getBoolFlag(args, "json")) {
      printJson(info);
      return;
    }
    process.stdout.write(`Target:    ${target.label}\n`);
    process.stdout.write(
      `Template:  ${info.templateId} (options: ${VALID_TEMPLATES.join(", ")})\n`,
    );
    process.stdout.write(`Theme:     ${info.themeId} (options: ${validThemes.join(", ")})\n`);
    return;
  }

  if (templateId && !(VALID_TEMPLATES as readonly string[]).includes(templateId)) {
    die(`Invalid --template "${templateId}". Valid: ${VALID_TEMPLATES.join(", ")}.`);
  }
  if (themeId && !validThemes.includes(themeId)) {
    die(`Invalid --theme "${themeId}". Valid: ${validThemes.join(", ")}.`);
  }

  const next = parseCv(
    applyCvMutation(target.cv, "updateTemplateOrTheme", { templateId, themeId }),
  );
  if (!next) die("Failed to validate template/theme update.");
  await target.save(next);

  if (getBoolFlag(args, "json")) {
    printJson({
      updated: true,
      kind: target.kind,
      id: target.id,
      templateId: next.templateId,
      themeId: next.themeId,
    });
    return;
  }
  process.stdout.write(
    `Updated ${target.label}: template=${next.templateId ?? "modern"}, theme=${next.themeId ?? "emerald"}\n`,
  );
}

/* --------- Reset Job CV Command --------- */

export async function resetCommand(args: ParsedArgs): Promise<void> {
  const jobId = await resolveJobId(args);
  const job = await getJobWithProfile(jobId);
  if (!job) die(`Job application not found: ${jobId}`);

  const baseCv = parseCv(job.userProfile.parsedProfileJson);
  if (!baseCv) die(`Base profile CV for ${job.userProfile.id} is invalid.`);

  await updateJob(job.id, { tweakedCvJson: JSON.stringify(baseCv) });

  if (getBoolFlag(args, "json")) {
    printJson({ reset: true, jobId: job.id, baseProfileId: job.userProfile.id });
    return;
  }
  process.stdout.write(
    `Reset job ${job.id} (${job.role} @ ${job.company}) CV back to base profile ${job.userProfile.name}\n`,
  );
}
