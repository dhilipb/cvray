"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Alert, Box, Button, Skeleton, Stack, Typography } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import type { CVData } from "@/lib/types";
import { TOKENS } from "@/theme";

/* --------- Dynamic PDF Preview --------- */

const PreviewStep = dynamic(() => import("@/components/cv/wizard/PreviewStep"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={480} />,
});

/* --------- Types --------- */

interface BaseCvTabProps {
  cv: CVData | null;
  cvError: string | null;
  onEdit: () => void;
}

/* --------- BaseCvTab Component --------- */

export function BaseCvTab({ cv, cvError, onEdit }: BaseCvTabProps) {
  if (cvError) {
    return <Alert severity="error">{cvError}</Alert>;
  }
  if (!cv) {
    return <Skeleton variant="rounded" height={480} />;
  }

  return (
    <Box>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", mb: 1.5 }}
      >
        <Typography variant="body2" sx={{ color: TOKENS.inkSecondary }}>
          Base CV preview. Edits here apply to future job applications; existing applications keep
          their own tailored copies.
        </Typography>
        <Button size="small" variant="contained" startIcon={<EditIcon />} onClick={onEdit}>
          Edit Base CV
        </Button>
      </Stack>
      <PreviewStep data={cv} />
    </Box>
  );
}
