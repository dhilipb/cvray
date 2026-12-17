"use client";

import React from "react";
import { Box, Button } from "@mui/material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface CvStyleToolbarProps {
  downloading: boolean;
  downloadLabel: string;
  onDownload: () => void;
}

/* --------- CvStyleToolbar Component --------- */

export function CvStyleToolbar({ downloading, downloadLabel, onDownload }: CvStyleToolbarProps) {
  return (
    <Box
      sx={{
        px: 2,
        py: 1,
        borderBottom: `1px solid ${TOKENS.border}`,
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        justifyContent: "space-between",
        alignItems: "center",
        bgcolor: TOKENS.surface1,
        flexShrink: 0,
      }}
    >
      <Box />

      <Button
        variant="contained"
        size="small"
        startIcon={<FileDownloadIcon sx={{ fontSize: "16px !important" }} />}
        disabled={downloading}
        onClick={onDownload}
      >
        {downloading ? "Preparing..." : downloadLabel}
      </Button>
    </Box>
  );
}
