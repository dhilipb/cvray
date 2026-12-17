"use client";

import React from "react";
import Link from "next/link";
import { Box, Button, Paper, Skeleton, Stack, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import type { JobWithProfileSummary } from "@/lib/types";
import { relativeTime } from "@/components/cv/jobUtils";
import { StatusChip } from "@/components/cv/StatusChip";
import { SectionTitle } from "@/components/layout/Page";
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
      <SectionTitle
        action={
          <Button
            component={Link}
            href="/applications"
            size="small"
            endIcon={<ArrowForwardIcon sx={{ fontSize: "16px !important" }} />}
            sx={{ color: TOKENS.inkSecondary }}
          >
            View all {applications.length}
          </Button>
        }
      >
        Recent applications
      </SectionTitle>

      {loading ? (
        <Stack spacing={1}>
          {[0, 1, 2].map((idx) => (
            <Skeleton key={idx} variant="rounded" height={40} />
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
            No job applications yet. Pick a Base CV above and click <strong>New job</strong> to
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
                  px: 1.5,
                  py: 0.75,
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
                  <Typography noWrap sx={{ fontWeight: 600, color: TOKENS.inkPrimary }}>
                    {job.role}
                  </Typography>
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{ color: TOKENS.inkMuted, display: "block" }}
                  >
                    {job.company} · {job.profileName} ·{" "}
                    {relativeTime(job.updatedAt || job.appliedAt)}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
                  <StatusChip status={job.status} />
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
