"use client";

// Everything that touches @react-pdf/renderer lives behind this module so pages can load it
// lazily (next/dynamic or import()) instead of shipping react-pdf in their first-load JS.
import { useEffect, useMemo, useState } from "react";
import { PDFViewer, pdf } from "@react-pdf/renderer";
import { CVData } from "@/lib/types";
import {
  ModernCV,
  ModernCoverLetter,
  MinimalistCV,
  MinimalistCoverLetter,
  ProfessionalCV,
  ProfessionalCoverLetter,
  CreativeCV,
  CreativeCoverLetter,
  COLOR_THEMES,
  DEFAULT_THEME,
} from "@/components/cv/templates";

const TEMPLATES = {
  modern: { cv: ModernCV, coverLetter: ModernCoverLetter },
  minimalist: { cv: MinimalistCV, coverLetter: MinimalistCoverLetter },
  professional: { cv: ProfessionalCV, coverLetter: ProfessionalCoverLetter },
  creative: { cv: CreativeCV, coverLetter: CreativeCoverLetter },
};

export type PdfKind = "cv" | "letter";

// PDF layout runs on the main thread; re-render at most this often while the user types.
const PREVIEW_DEBOUNCE_MS = 400;

function buildDocument(kind: PdfKind, data: CVData) {
  const t = TEMPLATES[data.templateId as keyof typeof TEMPLATES] ?? TEMPLATES.modern;
  const colors = COLOR_THEMES[data.themeId ?? DEFAULT_THEME] ?? COLOR_THEMES[DEFAULT_THEME];
  return kind === "cv" ? (
    <t.cv data={data} colors={colors} />
  ) : (
    <t.coverLetter content={data.coverLetter} data={data} colors={colors} />
  );
}

export default function PdfPreview({ kind, data }: { kind: PdfKind; data: CVData }) {
  const [shown, setShown] = useState(data);
  useEffect(() => {
    if (data === shown) return;
    const t = setTimeout(() => setShown(data), PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [data, shown]);

  const doc = useMemo(() => buildDocument(kind, shown), [kind, shown]);
  return (
    <PDFViewer width="100%" height="100%" style={{ border: "none", borderRadius: 0 }}>
      {doc}
    </PDFViewer>
  );
}

/** Renders the PDF only when asked, instead of on every edit like PDFDownloadLink. */
export async function downloadPdf(kind: PdfKind, data: CVData, fileName: string) {
  const blob = await pdf(buildDocument(kind, data)).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  // Give the browser a tick to start the download before revoking
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
