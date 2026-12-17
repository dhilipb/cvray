import { redirect } from "next/navigation";
import { getActiveContext, listProfiles } from "@/lib/store";

export const dynamic = "force-dynamic";

/* --------- My CV Redirect --------- */

/** Opens the Base CV the user last viewed, else the most recently updated one. */
export default async function MyCvPage() {
  const [profiles, ctx] = await Promise.all([listProfiles(), getActiveContext()]);
  if (profiles.length === 0) redirect("/");
  let target = profiles[0].id;
  for (let i = 0; i < profiles.length; i += 1) {
    if (profiles[i].id === ctx?.profileId) target = profiles[i].id;
  }
  redirect(`/profiles/${target}/jobs`);
}
