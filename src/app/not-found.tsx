"use client";

import React from "react";
import Link from "next/link";
import { Box, Button, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { TOKENS } from "@/theme";

/* --------- Not Found Page --------- */

export default function NotFound() {
  return (
    <Box
      sx={{
        minHeight: "60vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        p: 3,
      }}
    >
      <Typography
        sx={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
          color: TOKENS.inkMuted,
          mb: 1,
        }}
      >
        404
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
        Page not found
      </Typography>
      <Typography variant="body2" sx={{ color: TOKENS.inkSecondary, mb: 3, maxWidth: 360 }}>
        The workspace route you requested does not exist or was removed.
      </Typography>
      <Button
        component={Link}
        href="/"
        variant="contained"
        size="small"
        startIcon={<ArrowBackIcon fontSize="small" />}
      >
        Back to Workspace
      </Button>
    </Box>
  );
}
