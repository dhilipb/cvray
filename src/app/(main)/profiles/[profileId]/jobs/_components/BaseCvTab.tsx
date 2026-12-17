"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Alert, Box, Skeleton } from "@mui/material";
import type { CVData } from "@/lib/types";

/* --------- Dynamic PDF Preview --------- */

const PreviewStep = dynamic(() => import("@/components/cv/wizard/PreviewStep"), {
  ssr: false,
  loading: () => <Skeleton variant="rectangular" height="100%" />,
});

/* --------- BaseCvTab Component --------- */

/** Full-bleed Base CV preview; editing lives behind the header's Edit Base CV action. */
export function BaseCvTab({ cv, cvError }: { cv: CVData | null; cvError: string | null }) {
  if (cvError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {cvError}
      </Alert>
    );
  }
  return (
    <Box sx={{ flex: 1, minHeight: 0, mx: -2 }}>
      {cv ? <PreviewStep data={cv} fill /> : <Skeleton variant="rectangular" height="100%" />}
    </Box>
  );
}
