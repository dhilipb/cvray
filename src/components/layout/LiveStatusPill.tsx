"use client";

import React from "react";
import { Box } from "@mui/material";
import { TOKENS } from "@/theme";

/* --------- LiveStatusPill Component --------- */

export function LiveStatusPill({ connected }: { connected: boolean }) {
  return (
    <Box
      component="span"
      aria-label={connected ? "Live sync connected" : "Live sync disconnected"}
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, whiteSpace: "nowrap" }}
    >
      <Box
        component="span"
        sx={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          bgcolor: connected ? "#3DDC8C" : TOKENS.inkMuted,
        }}
      />
      {connected ? "live sync" : "offline"}
    </Box>
  );
}
