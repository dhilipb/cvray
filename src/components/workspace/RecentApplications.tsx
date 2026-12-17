"use client";

import React from "react";
import Link from "next/link";
import { Box, Button, Chip, Paper, Skeleton, Stack, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import type { JobWithProfileSummary } from "@/lib/types";
import { STATUS_COLORS, relativeTime } from "@/components/cv/jobUtils";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface RecentApplicationsProps {
  applications: JobWithProfileSummary[];
  loading: boolean;
  onOpenJob: (profileId: string, jobId: string) => void;
}

/* --------- RecentApplications Component --------- */

export function RecentApplications({ applications, loading, onOpenJob }: RecentApplicationsProps) {
  const recent = applications.slice(0, 6);

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1.25,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: TOKENS.inkPrimary }}>
          Recent Applications
        </Typography>
        <Button
          component={Link}
          href="/applications"
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: "14px !important" }} />}
          sx={{ color: TOKENS.inkSecondary, fontSize: "0.78rem" }}
        >
          View all ({applications.length})
        </Button>
      </Box>

      {loading ? (
        <Stack spacing={1}>
          {[0, 1, 2].map((idx) => (
            <Skeleton key={idx} variant="rounded" height={54} />
          ))}
        </Stack>
      ) : recent.length === 0 ? (
        <Paper
          sx={{
            p: 3,
            textAlign: "center",
            bgcolor: TOKENS.surface1,
            border: `1px solid ${TOKENS.border}`,
          }}
        >
          <Typography variant="body2" sx={{ color: TOKENS.inkSecondary }}>
            No job applications yet. Pick a Base CV above and click <strong>New Job</strong> to
            create a tailored CV for a specific position.
          </Typography>
        </Paper>
      ) : (
        <Paper
          sx={{
            bgcolor: TOKENS.surface1,
            border: `1px solid ${TOKENS.border}`,
            overflow: "hidden",
          }}
        >
          {recent.map((job, idx) => {
            const color = STATUS_COLORS[job.status] ?? STATUS_COLORS.Saved;
            return (
              <Box
                key={job.id}
                component="button"
                type="button"
                onClick={() => onOpenJob(job.userProfileId, job.id)}
                sx={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1.5,
                  px: 2,
                  py: 1.25,
                  textAlign: "left",
                  bgcolor: "transparent",
                  border: "none",
                  borderTop: idx > 0 ? `1px solid ${TOKENS.border}` : "none",
                  cursor: "pointer",
                  color: "inherit",
                  transition: "background-color 0.12s",
                  "&:hover": { bgcolor: TOKENS.surface2 },
                }}
              >
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontWeight: 600, color: TOKENS.inkPrimary }}
                  >
                    {job.role}
                  </Typography>
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{ color: TOKENS.inkSecondary, display: "block" }}
                  >
                    {job.company} · {job.profileName} ·{" "}
                    {relativeTime(job.updatedAt || job.appliedAt)}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
                  <Chip
                    size="small"
                    label={job.status}
                    sx={{
                      height: 22,
                      fontSize: "0.7rem",
                      bgcolor: TOKENS.surface2,
                      color,
                      border: `1px solid ${color}`,
                    }}
                  />
                  <ArrowForwardIcon sx={{ fontSize: 15, color: TOKENS.inkMuted }} />
                </Box>
              </Box>
            );
          })}
        </Paper>
      )}
    </Box>
  );
}
