"use client";

import React from "react";
import { Button, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { JobItemRow } from "@/components/cv/JobItemRow";
import type { Job } from "@/components/cv/jobUtils";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface ApplicationsListProps {
  loading: boolean;
  totalCount: number;
  jobs: Job[];
  showProfileBadge?: boolean;
  skeletonCount?: number;
  emptyMessage: string;
  filteredEmptyMessage: string;
  emptyAction?: React.ReactNode;
  onClearFilters: () => void;
  onOpenJob: (job: Job) => void;
  onStatusChange: (job: Job, status: string) => void;
  onEdit: (job: Job) => void;
  onDuplicate: (job: Job) => void;
  onDelete: (job: Job) => void;
}

/* --------- ApplicationsList Component --------- */

export function ApplicationsList({
  loading,
  totalCount,
  jobs,
  showProfileBadge = false,
  skeletonCount = 3,
  emptyMessage,
  filteredEmptyMessage,
  emptyAction,
  onClearFilters,
  onOpenJob,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
}: ApplicationsListProps) {
  if (loading) {
    const placeholders: React.ReactNode[] = [];
    for (let i = 0; i < skeletonCount; i += 1) {
      placeholders.push(<Skeleton key={i} variant="rounded" height={48} />);
    }
    return <Stack spacing={0.75}>{placeholders}</Stack>;
  }

  if (jobs.length === 0) {
    return (
      <Paper sx={{ p: 3, textAlign: "center", bgcolor: TOKENS.surface1 }}>
        <Typography variant="body2" sx={{ color: TOKENS.inkSecondary, mb: 1.5 }}>
          {totalCount === 0 ? emptyMessage : filteredEmptyMessage}
        </Typography>
        {totalCount === 0 ? (
          emptyAction
        ) : (
          <Button size="small" variant="outlined" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
      </Paper>
    );
  }

  return (
    <Stack spacing={0.75}>
      {jobs.map((job) => (
        <JobItemRow
          key={job.id}
          job={job}
          showProfileBadge={showProfileBadge}
          onClick={onOpenJob}
          onStatusChange={onStatusChange}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
        />
      ))}
    </Stack>
  );
}
