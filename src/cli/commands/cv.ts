import { applyCvMutation, parseCv } from "@/lib/cv/mutations";
import { getOrderedSectionIds } from "@/lib/cv/sections";
import {
  die,
  getBoolFlag,
  getStringFlag,
  printJson,
  printTable,
  readStdin,
  readTextFile,
  requireStringFlag,
  type ParsedArgs,
} from "../args";
import { atsCommand, coverLetterCommand, resetCommand, templateCommand } from "./cvExtras";
import { resolveCvTarget } from "./cvTarget";
import { CV_MUTATION_TOOLS, isKnownMutationTool } from "./cvTools";

/* --------- Types --------- */

type MutationArgsParam = Parameters<typeof applyCvMutation>[2];

/* --------- Core CV Subcommands --------- */

async function getCommand(args: ParsedArgs): Promise<void> {
  const target = await resolveCvTarget(args);
  if (getBoolFlag(args, "json")) {
    printJson({ target: { kind: target.kind, id: target.id }, cv: target.cv });
    return;
  }

  const { cv } = target;
  const sections = getOrderedSectionIds(cv);
  process.stdout.write(`Target:       ${target.label}\n`);
  process.stdout.write(`Name / Title: ${cv.name || "-"} — ${cv.title || "-"}\n`);
  process.stdout.write(`Contact:      ${cv.email || "-"} | ${cv.phone || "-"}\n`);
  process.stdout.write(`Template:     ${cv.templateId ?? "modern"} / ${cv.themeId ?? "emerald"}\n`);
  process.stdout.write(`Sections:     ${sections.join(", ")}\n`);
  process.stdout.write(
    `Cover Letter: ${cv.coverLetter ? `${cv.coverLetter.length} chars` : "none"}\n`,
  );

  if (cv.experience.length > 0) {
    process.stdout.write(`\nExperience (${cv.experience.length}):\n`);
    for (let i = 0; i < cv.experience.length; i += 1) {
      const exp = cv.experience[i];
      process.stdout.write(
        `  [${i}] ${exp.role} @ ${exp.company} (${exp.dates}) — ${exp.bulletPoints.length} bullets\n`,
      );
    }
  }
  if (cv.skills.length > 0) {
    process.stdout.write(`\nSkills (${cv.skills.length} groups):\n`);
    for (let i = 0; i < cv.skills.length; i += 1) {
      process.stdout.write(`  - ${cv.skills[i].name}: ${cv.skills[i].items}\n`);
    }
  }
}

async function setCommand(args: ParsedArgs): Promise<void> {
  const target = await resolveCvTarget(args);
  const filePath = getStringFlag(args, "file");
  const useStdin = getBoolFlag(args, "stdin");

  if (!filePath && !useStdin) {
    die("Usage: cvray cv set [--profile <id> | --job <id>] (--file <path.json> | --stdin)");
  }
  if (filePath && useStdin) {
    die("Specify either --file or --stdin, not both.");
  }

  const raw = filePath ? await readTextFile(filePath) : await readStdin();
  const validated = parseCv(raw);
  if (!validated) die("Input failed CVData validation (or exceeds size limit).");

  await target.save(validated);

  if (getBoolFlag(args, "json")) {
    printJson({ updated: true, kind: target.kind, id: target.id, cv: validated });
    return;
  }
  process.stdout.write(`Saved validated CV to ${target.label}\n`);
}

async function mutateCommand(args: ParsedArgs): Promise<void> {
  const target = await resolveCvTarget(args);
  const toolName = requireStringFlag(
    args,
    "tool",
    "Missing required --tool <toolName>. Run `cvray cv tools`.",
  );
  if (!isKnownMutationTool(toolName)) {
    die(`Unknown tool "${toolName}". Run \`cvray cv tools\` to see supported tools.`);
  }

  const argsRaw = getStringFlag(args, "args");
  const rawPayload =
    argsRaw !== undefined ? argsRaw : getBoolFlag(args, "stdin") ? await readStdin() : undefined;
  if (rawPayload === undefined) {
    die("Missing required --args '<json>' (or --stdin).");
  }

  let parsedArgs: unknown;
  try {
    parsedArgs = JSON.parse(rawPayload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    die(`Invalid JSON in --args: ${msg}`);
  }

  if (!parsedArgs || typeof parsedArgs !== "object" || Array.isArray(parsedArgs)) {
    die("--args must be a JSON object.");
  }

  const mutated = applyCvMutation(target.cv, toolName, parsedArgs as MutationArgsParam);
  const validated = parseCv(mutated);
  if (!validated) die(`Mutation "${toolName}" produced invalid CVData.`);

  await target.save(validated);

  if (getBoolFlag(args, "json")) {
    printJson({ updated: true, tool: toolName, kind: target.kind, id: target.id, cv: validated });
    return;
  }
  process.stdout.write(`Applied ${toolName} to ${target.label}\n`);
}

function toolsCommand(args: ParsedArgs): void {
  if (getBoolFlag(args, "json")) {
    printJson(CV_MUTATION_TOOLS);
    return;
  }

  const rows: string[][] = [];
  for (let i = 0; i < CV_MUTATION_TOOLS.length; i += 1) {
    const t = CV_MUTATION_TOOLS[i];
    rows.push([t.name, t.argsShape]);
  }
  printTable(["Tool", "Args Shape"], rows);
}

/* --------- Dispatcher --------- */

export async function runCvCommand(args: ParsedArgs): Promise<void> {
  const sub = args.positionals[1];
  switch (sub) {
    case "get":
    case "show":
      return getCommand(args);
    case "set":
      return setCommand(args);
    case "mutate":
      return mutateCommand(args);
    case "tools":
      toolsCommand(args);
      return;
    case "ats":
      return atsCommand(args);
    case "cover-letter":
    case "cl":
      return coverLetterCommand(args);
    case "template":
      return templateCommand(args);
    case "reset":
      return resetCommand(args);
    default:
      die(
        "Unknown cv subcommand. Use: get, set, mutate, tools, ats, cover-letter, template, reset.",
      );
  }
}
