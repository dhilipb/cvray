import type { CVData, Profile } from "@/lib/types";

/* --------- Types --------- */

export type ProfileWithCount = Profile & { _count?: { JobApplications: number } };

/* --------- Profile Card Helpers --------- */

export function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "CV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function parseProfileCv(raw: string | null | undefined): Partial<CVData> {
  try {
    return (JSON.parse(raw || "{}") as Partial<CVData>) ?? {};
  } catch {
    return {};
  }
}

export function extractTopSkills(cvData: Partial<CVData>, limit = 4): string[] {
  const topSkills: string[] = [];
  if (!Array.isArray(cvData.skills)) return topSkills;
  for (let i = 0; i < cvData.skills.length; i += 1) {
    const cat = cvData.skills[i];
    if (typeof cat?.items === "string") {
      const items = cat.items.split(/,\s*/g);
      for (let j = 0; j < items.length; j += 1) {
        const trimmed = items[j].trim();
        if (trimmed && topSkills.length < limit) {
          topSkills.push(trimmed);
        }
      }
    }
  }
  return topSkills;
}
