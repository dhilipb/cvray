"use client";

import React, { memo } from "react";
import { Card, CardActionArea, Box, Typography, Tooltip, Chip } from "@mui/material";
import { TOKENS } from "@/theme";
import { STATUS_COLORS, type Job, relativeTime } from "./jobUtils";
import { JobRowActions } from "./JobRowActions";

/* --------- Types --------- */

interface JobItemRowProps {
  job: Job;
  showProfileBadge?: boolean;
  onClick: (job: Job) => void;
  onStatusChange: (job: Job, status: string) => void;
  onEdit: (job: Job) => void;
  onDuplicate: (job: Job) => void;
  onDelete: (job: Job) => void;
}

/* --------- JobItemRow Component --------- */

export const JobItemRow = memo(function JobItemRow({
  job,
  showProfileBadge = false,
  onClick,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
}: JobItemRowProps) {
  const color = STATUS_COLORS[job.status] ?? STATUS_COLORS.Saved;

  return (
    <Card
      sx={{
        bgcolor: TOKENS.surface1,
        border: `1px solid ${TOKENS.border}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 1.5,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        transition: "border-color 0.15s",
        "&:hover": { borderColor: TOKENS.borderHover, borderLeftColor: color },
      }}
    >
      <CardActionArea
        onClick={() => onClick(job)}
        aria-label={`Open tailored CV for ${job.role} at ${job.company}`}
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          px: 2,
          py: 1.5,
          minWidth: 0,
          "&:hover": { bgcolor: "transparent" },
          "& .MuiCardActionArea-focusHighlight": { bgcolor: "transparent" },
          "&.Mui-focusVisible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: -2 },
        }}
      >
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{
                fontWeight: 600,
                fontFamily: '"Outfit", sans-serif',
                color: TOKENS.inkPrimary,
                fontSize: "0.95rem",
              }}
            >
              {job.role}
            </Typography>
            {showProfileBadge && job.profileName && (
              <Chip
                size="small"
                label={job.profileName}
                sx={{
                  height: 20,
                  fontSize: "0.68rem",
                  bgcolor: TOKENS.surface2,
                  color: TOKENS.inkSecondary,
                  border: `1px solid ${TOKENS.border}`,
                  flexShrink: 0,
                }}
              />
            )}
          </Box>
          <Typography
            variant="caption"
            sx={{ color: TOKENS.inkSecondary, display: "block" }}
            noWrap
          >
            {job.company}
            <Box component="span" sx={{ mx: 0.75, color: TOKENS.inkMuted }}>
              ·
            </Box>
            <Tooltip title={new Date(job.appliedAt).toLocaleString()}>
              <span>Added {relativeTime(job.appliedAt)}</span>
            </Tooltip>
            {job.updatedAt && job.updatedAt !== job.appliedAt && (
              <>
                <Box component="span" sx={{ mx: 0.75, color: TOKENS.inkMuted }}>
                  ·
                </Box>
                <span>Updated {relativeTime(job.updatedAt)}</span>
              </>
            )}
          </Typography>
        </Box>
      </CardActionArea>

      <JobRowActions
        job={job}
        color={color}
        onStatusChange={onStatusChange}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
      />
    </Card>
  );
});
