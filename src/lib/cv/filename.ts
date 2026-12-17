/* --------- Filename Sanitization --------- */

const WINDOWS_RESERVED_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const MAX_STEM_LENGTH = 120;

export function buildSafeFileName(
  parts: (string | undefined | null)[],
  ext: string,
  suffix?: string,
): string {
  const allParts = [...parts, suffix];
  const clean: string[] = [];
  for (let i = 0; i < allParts.length; i += 1) {
    const part = (allParts[i] || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);
    if (part) clean.push(part);
  }

  let stem = clean.join("_").slice(0, MAX_STEM_LENGTH).replace(/_+$/, "") || "document";
  if (WINDOWS_RESERVED_RE.test(stem)) {
    stem = `${stem}_file`;
  }
  const cleanExt = ext.replace(/^\.+/, "") || "pdf";
  return `${stem}.${cleanExt}`;
}

/** Builds e.g. "Jane_Doe_Acme_Inc_Senior_Engineer_CV.pdf" from arbitrary user text. */
export function buildPdfFileName(parts: (string | undefined | null)[], suffix?: string): string {
  return buildSafeFileName(parts, "pdf", suffix);
}
