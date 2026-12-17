"use client";

import React from "react";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { TOKENS } from "@/theme";

/* --------- PageContainer --------- */

/** `fill` stretches the last child to the full panel height (e.g. a document preview). */
export function PageContainer({
  children,
  fill = false,
}: {
  children: React.ReactNode;
  fill?: boolean;
}) {
  return (
    <Box
      sx={
        fill
          ? { px: 2, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }
          : { px: 2, pb: 3 }
      }
    >
      {children}
    </Box>
  );
}

/* --------- PageHeader (sticky panel bar) --------- */

interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  onBack,
  backLabel = "Back",
}: PageHeaderProps) {
  return (
    <Stack
      direction="row"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 2,
        mx: -2,
        mb: 2,
        px: 2,
        minHeight: 40,
        alignItems: "center",
        gap: 1.5,
        flexWrap: "wrap",
        bgcolor: TOKENS.canvas,
        borderBottom: `1px solid ${TOKENS.border}`,
      }}
    >
      {onBack && (
        <IconButton
          aria-label={backLabel}
          onClick={onBack}
          sx={{ ml: -0.75, color: TOKENS.inkSecondary }}
        >
          <ArrowBackIcon sx={{ fontSize: 16 }} />
        </IconButton>
      )}
      <Typography
        component="h1"
        noWrap
        sx={{ fontSize: "0.82rem", fontWeight: 700, color: TOKENS.inkPrimary, minWidth: 0 }}
      >
        {eyebrow && (
          <Box component="span" sx={{ color: TOKENS.inkMuted, fontWeight: 500 }}>
            {eyebrow}
            <Box component="span" sx={{ mx: 0.75 }}>
              /
            </Box>
          </Box>
        )}
        {title}
      </Typography>
      {subtitle && (
        <Typography
          noWrap
          sx={{
            display: { xs: "none", md: "block" },
            flex: 1,
            minWidth: 0,
            fontSize: "0.72rem",
            color: TOKENS.inkMuted,
          }}
        >
          {subtitle}
        </Typography>
      )}
      <Box sx={{ flex: 1, display: subtitle ? { xs: "block", md: "none" } : "block" }} />
      {actions && (
        <Stack direction="row" sx={{ gap: 0.75, py: 0.75, flexWrap: "wrap", flexShrink: 0 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}

/* --------- SectionTitle (explorer-style label) --------- */

export function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", justifyContent: "space-between", minHeight: 26, mb: 1 }}
    >
      <Typography variant="overline" component="h2" sx={{ color: TOKENS.inkSecondary }}>
        {children}
      </Typography>
      {action}
    </Stack>
  );
}
