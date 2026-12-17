import { die, getBoolFlag, parseArgs } from "./args";
import { runCvCommand } from "./commands/cv";
import { runJobCommand } from "./commands/jobs";
import { runProfileCommand } from "./commands/profiles";
import { runContext, runSeed, runStatus } from "./commands/status";

/* --------- Help Text --------- */

const HELP_TEXT = `cvray — Local CLI for CVRay profiles, job applications, CVs, cover letters & ATS scoring

USAGE
  cvray <command> [subcommand] [flags]

WORKSPACE
  cvray status [--json]
  cvray context [--json]                          Show active UI page, profile & job
  cvray seed [--json]                             Seed a sample profile and job application

PROFILES (Base CVs)
  cvray profile list [--json]
  cvray profile get <id> [--json]
  cvray profile create --name <name> [--description <d>] [--email <e>] [--cv-file <path.json|txt>] [--json]
  cvray profile update <id> [--name <n>] [--description <d>] [--email <e>] [--json]
  cvray profile delete <id> [--json]

JOB APPLICATIONS (Each snapshots its profile's Base CV)
  Ids are optional for get/update/duplicate (and --profile for create): the active UI page is used.
  --stdin can supply the job description for create/update.
  cvray job list [--profile <id>] [--status <s...>] [--search <q>] [--json]
  cvray job get <jobId> [--json]
  cvray job create --profile <id> --company <c> --role <r> [--status <Saved|Applied|Interviewing|Offer|Rejected>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
  cvray job update <jobId> [--company <c>] [--role <r>] [--status <s>] [--url <u>] [--jd <text> | --jd-file <path>] [--notes <n>] [--json]
  cvray job duplicate [jobId] [--json]
  cvray job delete <jobId> [--json]

CV, COVER LETTER & ATS (Defaults to active UI job/profile if --job / --profile omitted)
  cvray cv get [--profile <id> | --job <id>] [--json]
  cvray cv set [--profile <id> | --job <id>] (--file <path.json> | --stdin) [--json]
  cvray cv mutate [--profile <id> | --job <id>] --tool <name> --args '<json>' [--json]
  cvray cv tools [--json]                         List all mutation tool names & arg shapes
  cvray cv ats [--job <jobId>] [--json]           Compute ATS keyword match score vs JD
  cvray cv cover-letter [--profile <id> | --job <id>] [--set <text> | --file <path> | --stdin] [--json]
  cvray cv template [--profile <id> | --job <id>] [--template <modern|minimalist|professional|creative>] [--theme <emerald|blue|violet|amber|rose|slate>] [--json]
  cvray cv reset [--job <jobId>] [--json]         Reset job's tailored CV back to its Base CV

EXAMPLES
  cvray context
  cvray cv ats --json
  cvray cv mutate --tool updateSummary --args '{"summary":"Staff engineer..."}'
`;

/* --------- Main Entrypoint --------- */

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args.positionals[0];

  if (!cmd || cmd === "help" || getBoolFlag(args, "help")) {
    process.stdout.write(HELP_TEXT);
    return;
  }

  switch (cmd) {
    case "status":
      await runStatus(args);
      return;
    case "context":
      await runContext(args);
      return;
    case "seed":
      await runSeed(args);
      return;
    case "profile":
    case "profiles":
      await runProfileCommand(args);
      return;
    case "job":
    case "jobs":
      await runJobCommand(args);
      return;
    case "cv":
      await runCvCommand(args);
      return;
    default:
      die(`Unknown command "${cmd}". Run \`cvray help\` for usage.`);
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  die(message);
});
