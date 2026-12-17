"use client";

import React from "react";
import { Box, Paper, Skeleton, Typography } from "@mui/material";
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
    <Paper sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
      {tiles.map((tile, i) => (
        <Box
          key={tile.label}
          sx={{
            px: 1.5,
            py: 1,
            borderLeft: { md: i > 0 ? `1px solid ${TOKENS.border}` : "none" },
            borderTop: { xs: i > 1 ? `1px solid ${TOKENS.border}` : "none", md: "none" },
            borderRight: { xs: i % 2 === 0 ? `1px solid ${TOKENS.border}` : "none", md: "none" },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: tile.accent }} />
            <Typography variant="overline" sx={{ color: TOKENS.inkSecondary }}>
              {tile.label}
            </Typography>
          </Box>
          {loading ? (
            <Skeleton variant="text" width={40} height={28} />
          ) : (
            <Typography
              sx={{
                fontSize: "1.35rem",
                fontWeight: 700,
                lineHeight: 1.2,
                color: TOKENS.inkPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {tile.value}
            </Typography>
          )}
        </Box>
      ))}
    </Paper>
  );
}
