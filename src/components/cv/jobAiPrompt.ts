import type { JobFormValues } from "./JobFormFields";

/* --------- AI Dock Prompt for New Job --------- */

// Single line: the dock submits on newline.
export function buildNewJobPrompt(jobId: string, form: JobFormValues): string | null {
  const hasSource = Boolean(form.jobDescription.trim() || form.url.trim());
  if (!hasSource) return null;
  const fill = [!form.company.trim() && "company", !form.role.trim() && "role"].filter(Boolean);
  const fillStep = fill.length
    ? `Set the real ${fill.join(" and ")} with \`cvray job update ${jobId} --company <c> --role <r>\`. `
    : "";
  return (
    `Job ${jobId} was just created from pasted input. Run \`cvray job get ${jobId}\`. ` +
    `If the job description is only a link (or empty with a URL), fetch the page, then save the full description text with \`cvray job update ${jobId} --stdin\` and the link with --url. ` +
    fillStep +
    `Then tailor this job's CV copy to the job spec: read it with \`cvray cv get --job ${jobId}\`, reorder/reword summary, skills and bullets to match the JD keywords (never invent experience), save with \`cvray cv set --job ${jobId} --stdin\`, and check \`cvray cv ats --job ${jobId}\`.`
  );
}
