"use client";

import React from "react";
import { Box, Grid, Paper, Skeleton, Typography } from "@mui/material";
import { STATUS_COLORS } from "@/components/cv/jobUtils";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface DashboardMetricsProps {
  profileCount: number;
  applicationCount: number;
  interviewingCount: number;
  offerCount: number;
  loading: boolean;
}

/* --------- DashboardMetrics Component --------- */

export function DashboardMetrics({
  profileCount,
  applicationCount,
  interviewingCount,
  offerCount,
  loading,
}: DashboardMetricsProps) {
  const tiles = [
    { label: "Base CVs", value: profileCount, accent: TOKENS.accent },
    { label: "Applications", value: applicationCount, accent: STATUS_COLORS.Applied },
    { label: "Interviewing", value: interviewingCount, accent: STATUS_COLORS.Interviewing },
    { label: "Offers", value: offerCount, accent: STATUS_COLORS.Offer },
  ];

  return (
    <Grid container spacing={1.5}>
      {tiles.map((tile) => (
        <Grid size={{ xs: 6, md: 3 }} key={tile.label}>
          <Paper
            sx={{
              p: 2,
              bgcolor: TOKENS.surface1,
              border: `1px solid ${TOKENS.border}`,
              borderRadius: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.75 }}>
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  bgcolor: tile.accent,
                  flexShrink: 0,
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  color: TOKENS.inkSecondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  fontSize: "0.7rem",
                }}
              >
                {tile.label}
              </Typography>
            </Box>
            {loading ? (
              <Skeleton variant="text" width={52} height={36} />
            ) : (
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: TOKENS.inkPrimary,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, "Outfit", monospace',
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1.1,
                }}
              >
                {tile.value}
              </Typography>
            )}
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}
