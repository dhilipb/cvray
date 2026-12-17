import type { ActiveContext } from "@/lib/types";

/* --------- Page Descriptions --------- */

export interface PageInfo {
  page: string;
  description: string;
  hints: string[];
}

export function describePage(ctx: ActiveContext | null): PageInfo {
  if (!ctx) {
    return {
      page: "unknown",
      description: "No UI page recorded yet. Open CVRay in the browser.",
      hints: ["cvray status", "cvray profile list", "cvray job list"],
    };
  }
  const route = ctx.route;
  const p = ctx.profileId ?? "<profileId>";
  const j = ctx.jobId ?? "<jobId>";

  if (/\/jobs\/[^/]+\/cv/.test(route)) {
    return {
      page: "job-cv-editor",
      description: "User is editing the tailored CV / cover letter for one job application.",
      hints: [
        "cvray cv get",
        "cvray job get",
        "cvray cv ats",
        'cvray cv mutate --tool updateSummary --args \'{"summary":"..."}\'',
        "cvray cv cover-letter --stdin",
        "cvray cv reset",
      ],
    };
  }
  if (/\/profiles\/[^/]+\/jobs/.test(route)) {
    return {
      page: "profile-jobs",
      description: `User is viewing job applications of profile ${p}.`,
      hints: [
        "cvray job list --profile " + p,
        `cvray job create --profile ${p} --company <c> --role <r> --jd-file <path>`,
        "cvray cv get --profile " + p,
      ],
    };
  }
  if (/\/profiles\/[^/]+\/edit/.test(route)) {
    return {
      page: "profile-editor",
      description: "User is editing a profile's Base CV.",
      hints: ["cvray cv get", "cvray cv mutate --tool <name> --args '<json>'", "cvray cv tools"],
    };
  }
  if (route.startsWith("/profiles")) {
    return {
      page: "profiles",
      description: "User is browsing all profiles (Base CVs).",
      hints: ["cvray profile list", "cvray profile create --name <n>"],
    };
  }
  if (route.startsWith("/applications")) {
    return {
      page: "applications",
      description: "User is viewing all job applications across profiles.",
      hints: ["cvray job list", `cvray job update ${j} --status Applied`],
    };
  }
  if (route.startsWith("/my-cv")) {
    return {
      page: "my-cv",
      description: "User is viewing their CV page.",
      hints: ["cvray cv get", "cvray profile list"],
    };
  }
  return {
    page: route === "/" ? "home" : route,
    description: "Dashboard / other page.",
    hints: ["cvray status", "cvray profile list", "cvray job list"],
  };
}
