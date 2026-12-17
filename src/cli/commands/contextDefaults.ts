import { getActiveContext } from "@/lib/store";
import { die, getStringFlag, type ParsedArgs } from "../args";

/* --------- Context-Aware ID Defaults --------- */

/** Job id from positional `idx`, else --job, else the active UI job. */
export async function jobIdOrContext(
  args: ParsedArgs,
  idx: number,
  usage: string,
): Promise<string> {
  const id = args.positionals[idx] ?? getStringFlag(args, "job");
  if (id) return id;
  const ctx = await getActiveContext();
  if (ctx?.jobId) return ctx.jobId;
  return die(`${usage}\n(or open a job in the CVRay UI to use it as default)`);
}

/** Profile id from positional `idx`, else --profile, else active UI profile. */
export async function profileIdOrContext(
  args: ParsedArgs,
  idx: number,
  usage: string,
): Promise<string> {
  const id = args.positionals[idx] ?? getStringFlag(args, "profile");
  if (id) return id;
  const ctx = await getActiveContext();
  if (ctx?.profileId) return ctx.profileId;
  return die(`${usage}\n(or open a profile in the CVRay UI to use it as default)`);
}
