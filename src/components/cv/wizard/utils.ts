import { MAX_CV_JSON_LENGTH, parseCv } from "@/lib/cv/mutations";
import { CVData } from "@/lib/types";

export type StepErrors = Record<string, string>;

/* --------- Normalization & Cleanup --------- */

/** Fill missing fields so every input stays controlled and every list is an array. */
export function normalizeCV<T extends Partial<CVData>>(d: T): T & CVData {
  const rawSkills = Array.isArray(d.skills) ? d.skills : [];
  const rawExp = Array.isArray(d.experience) ? d.experience : [];
  const rawEdu = Array.isArray(d.education) ? d.education : [];
  const rawCerts = Array.isArray(d.certifications) ? d.certifications : [];

  return {
    ...d,
    name: d.name ?? "",
    title: d.title ?? "",
    email: d.email ?? "",
    phone: d.phone ?? "",
    location: d.location ?? "",
    linkedin: d.linkedin ?? "",
    summary: d.summary ?? "",
    coverLetter: d.coverLetter ?? "",
    other: { label: d.other?.label ?? "", value: d.other?.value ?? "" },
    skills: rawSkills.map((s) => ({ ...s, name: s?.name ?? "", items: s?.items ?? "" })),
    experience: rawExp.map((e) => ({
      ...e,
      role: e?.role ?? "",
      company: e?.company ?? "",
      client: e?.client ?? "",
      dates: e?.dates ?? "",
      bulletPoints: Array.isArray(e?.bulletPoints) && e.bulletPoints.length ? e.bulletPoints : [""],
    })),
    education: rawEdu.map((e) => ({
      ...e,
      degree: e?.degree ?? "",
      institution: e?.institution ?? "",
      location: e?.location ?? "",
      details: e?.details ?? "",
    })),
    certifications: rawCerts.map((c) => ({
      ...c,
      name: c?.name ?? "",
      date: c?.date ?? "",
    })),
  };
}

/** Strips editor placeholder empty fields (empty `other`, phantom `[""]` bullets) before saving. */
export function cleanCVForSave<T extends CVData>(d: T): T {
  const hasOther = Boolean(d.other?.label?.trim() || d.other?.value?.trim());
  const cleanedExperience = (d.experience || []).map((e) => ({
    ...e,
    bulletPoints: (e.bulletPoints || []).filter((bp) => bp.trim().length > 0),
  }));
  const result = {
    ...d,
    experience: cleanedExperience,
  };
  if (!hasOther) {
    delete result.other;
  }
  return result;
}

/** Parse untrusted JSON (file import / localStorage draft) into CVData, or throw. */
export function parseCV(text: string): CVData {
  if (text.length > MAX_CV_JSON_LENGTH * 2) {
    throw new Error("CV JSON file is too large.");
  }
  const parsed = parseCv(text);
  if (!parsed) throw new Error("Invalid CV JSON structure or exceeds size limit.");
  return normalizeCV(parsed);
}

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Split pasted multi-line text into bullets, stripping list markers like "•", "-", "*", "1.". */
export function splitBullets(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[•\-*–]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateStep(step: string, d: CVData & { profileName?: string }): StepErrors {
  const e: StepErrors = {};
  if (step === "Metadata" && !d.profileName?.trim()) e.profileName = "Profile name is required";
  if (step === "Personal Info") {
    if (!d.name.trim()) e.name = "Full name is required";
    if (d.email.trim() && !EMAIL_RE.test(d.email.trim())) e.email = "Enter a valid email address";
  }
  return e;
}
