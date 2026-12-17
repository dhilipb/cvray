"use client";

import React from "react";
import { Box } from "@mui/material";
import { MONO } from "@/theme";
import { STATUS_COLORS } from "./jobUtils";

/* --------- StatusChip Component --------- */

export function StatusChip({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? STATUS_COLORS.Saved;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        px: 0.75,
        height: 20,
        borderRadius: 0.5,
        fontFamily: MONO,
        fontSize: "0.68rem",
        fontWeight: 600,
        color,
        // 8-digit hex: status colour at ~12% opacity
        bgcolor: `${color}1F`,
        whiteSpace: "nowrap",
      }}
    >
      <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: color }} />
      {status}
    </Box>
  );
}
