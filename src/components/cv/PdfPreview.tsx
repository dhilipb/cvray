"use client";

// Everything that touches @react-pdf/renderer lives behind this module so pages can load it
// lazily (next/dynamic or import()) instead of shipping react-pdf in their first-load JS.
import React, { Component, memo, useEffect, useMemo, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { PDFViewer, pdf } from "@react-pdf/renderer";
import type { CVData } from "@/lib/types";
import { ModernCV, ModernCoverLetter } from "@/components/cv/templates";
import { TOKENS } from "@/theme";

export type PdfKind = "cv" | "letter";

// PDF layout runs on the main thread; re-render at most this often while the user types.
const PREVIEW_DEBOUNCE_MS = 400;
const BLOB_REVOKE_DELAY_MS = 10_000;

/* --------- Error Boundary --------- */

interface BoundaryState {
  hasError: boolean;
}

class PdfErrorBoundary extends Component<
  { children: React.ReactNode; onRetry: () => void },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Box
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 1.5,
          p: 3,
          bgcolor: TOKENS.surface1,
          textAlign: "center",
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Unable to render PDF preview (check connection for fonts or retry).
        </Typography>
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            this.setState({ hasError: false });
            this.props.onRetry();
          }}
        >
          Retry Preview
        </Button>
      </Box>
    );
  }
}

/* --------- Document Builder --------- */

function buildDocument(kind: PdfKind, data: CVData) {
  return kind === "cv" ? (
    <ModernCV data={data} />
  ) : (
    <ModernCoverLetter content={data.coverLetter} data={data} />
  );
}

/* --------- PdfPreview Component --------- */

function letterSignature(data: CVData): string {
  return JSON.stringify([
    data.name,
    data.title,
    data.email,
    data.phone,
    data.location,
    data.linkedin,
    data.coverLetter,
  ]);
}

const PdfPreviewInner = ({ kind, data }: { kind: PdfKind; data: CVData }) => {
  const [shown, setShown] = useState(data);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (data === shown) return;
    if (kind === "letter" && letterSignature(data) === letterSignature(shown)) return;
    const t = setTimeout(() => setShown(data), PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [data, shown, kind]);

  const doc = useMemo(() => buildDocument(kind, shown), [kind, shown]);

  return (
    <PdfErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      <PDFViewer
        key={retryKey}
        width="100%"
        height="100%"
        style={{ border: "none", borderRadius: 0 }}
      >
        {doc}
      </PDFViewer>
    </PdfErrorBoundary>
  );
};

export default memo(PdfPreviewInner);

/* --------- PDF Download --------- */

/** Renders the PDF only when asked, instead of on every edit like PDFDownloadLink. */
export async function downloadPdf(kind: PdfKind, data: CVData, fileName: string) {
  const blob = await pdf(buildDocument(kind, data)).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), BLOB_REVOKE_DELAY_MS);
}
