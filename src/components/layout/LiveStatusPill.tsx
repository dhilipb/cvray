"use client";

import React from "react";
import { Box, Typography } from "@mui/material";
import { TOKENS } from "@/theme";

/* --------- LiveStatusPill Component --------- */

export function LiveStatusPill({ connected }: { connected: boolean }) {
  return (
    <Box
      aria-label={connected ? "Live sync connected" : "Live sync disconnected"}
      sx={{
        display: { xs: "none", sm: "flex" },
        alignItems: "center",
        gap: 0.75,
        px: 1,
        py: 0.375,
        borderRadius: 1,
        bgcolor: TOKENS.surface2,
        border: `1px solid ${TOKENS.border}`,
      }}
    >
      <Box
        sx={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          bgcolor: connected ? TOKENS.accent : TOKENS.inkMuted,
        }}
      />
      <Typography
        variant="caption"
        sx={{
          fontSize: "0.72rem",
          fontWeight: 600,
          color: connected ? TOKENS.inkPrimary : TOKENS.inkMuted,
          lineHeight: 1,
        }}
      >
        {connected ? "Live" : "Offline"}
      </Typography>
    </Box>
  );
}
