/* --------- Job Status Pipeline --------- */

export const JOB_STATUSES = ["Saved", "Applied", "Interviewing", "Offer", "Rejected"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const STATUS_COLORS: Record<string, string> = {
  Saved: "#94A3B8",
  Applied: "#60A5FA",
  Interviewing: "#FBBF24",
  Offer: "#34D399",
  Rejected: "#F87171",
};

export interface Job {
  id: string;
  userProfileId?: string;
  profileName?: string;
  company: string;
  role: string;
  status: string;
  appliedAt: string;
  updatedAt?: string;
  url?: string | null;
  jobDescription?: string | null;
  notes?: string | null;
  tweakedCvJson?: string | null;
}

/* --------- Helpers --------- */

/** Only http(s) links are rendered as anchors; blocks javascript: and similar schemes. */
export const isSafeUrl = (url?: string | null): url is string => !!url && /^https?:\/\//i.test(url);

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export function relativeTime(date: string | Date): string {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  for (let i = 0; i < UNITS.length; i += 1) {
    const [unit, size] = UNITS[i];
    if (Math.abs(seconds) >= size) {
      return rtf.format(Math.round(seconds / size), unit);
    }
  }
  return "just now";
}

/* --------- Filtering & Sorting --------- */

const toTime = (d?: string) => (d ? new Date(d).getTime() : 0);

export function countJobStatuses<T extends Job>(
  jobs: T[],
  profileFilter?: string,
): Record<string, number> {
  const counts: Record<string, number> = { All: 0 };
  for (let i = 0; i < jobs.length; i += 1) {
    const j = jobs[i];
    if (profileFilter && profileFilter !== "all" && j.userProfileId !== profileFilter) continue;
    counts.All += 1;
    counts[j.status] = (counts[j.status] ?? 0) + 1;
  }
  return counts;
}

export function filterAndSortJobs<T extends Job>(
  jobs: T[],
  opts: { statusFilter: string; query: string; sortBy: string; profileFilter?: string },
): T[] {
  const q = opts.query.trim().toLowerCase();
  const list: T[] = [];
  for (let i = 0; i < jobs.length; i += 1) {
    const j = jobs[i];
    if (
      opts.profileFilter &&
      opts.profileFilter !== "all" &&
      j.userProfileId !== opts.profileFilter
    )
      continue;
    if (opts.statusFilter !== "All" && j.status !== opts.statusFilter) continue;
    if (
      q &&
      !j.role.toLowerCase().includes(q) &&
      !j.company.toLowerCase().includes(q) &&
      !(j.profileName ?? "").toLowerCase().includes(q) &&
      !(j.notes ?? "").toLowerCase().includes(q)
    ) {
      continue;
    }
    list.push(j);
  }
  list.sort((a, b) => {
    if (opts.sortBy === "oldest") return toTime(a.appliedAt) - toTime(b.appliedAt);
    if (opts.sortBy === "updated") return toTime(b.updatedAt) - toTime(a.updatedAt);
    if (opts.sortBy === "company") return a.company.localeCompare(b.company);
    if (opts.sortBy === "role") return a.role.localeCompare(b.role);
    return toTime(b.appliedAt) - toTime(a.appliedAt);
  });
  return list;
}
