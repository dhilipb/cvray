"use client";

import React from "react";
import { Box, Grid, Skeleton, Typography } from "@mui/material";
import { ProfileCard, type ProfileWithCount } from "@/components/cv/ProfileCard";
import { TOKENS } from "@/theme";
import { BaseCvDropzone } from "./BaseCvDropzone";

/* --------- Types --------- */

interface BaseCvGridSectionProps {
  profiles: ProfileWithCount[];
  loading: boolean;
  seeding: boolean;
  onOpenJobs: (id: string) => void;
  onEditProfile: (id: string) => void;
  onNewJob: (profile: ProfileWithCount) => void;
  onDeleteProfile: (profile: ProfileWithCount) => void;
  onFilePicked: (file: File) => void;
  onOpenUpload: () => void;
  onLoadSample: () => void;
}

/* --------- BaseCvGridSection Component --------- */

export function BaseCvGridSection({
  profiles,
  loading,
  seeding,
  onOpenJobs,
  onEditProfile,
  onNewJob,
  onDeleteProfile,
  onFilePicked,
  onOpenUpload,
  onLoadSample,
}: BaseCvGridSectionProps) {
  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: TOKENS.inkPrimary, mb: 1.25 }}>
        Base CVs ({profiles.length})
      </Typography>
      {loading ? (
        <Grid container spacing={2}>
          {[0, 1, 2].map((i) => (
            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={i}>
              <Skeleton variant="rounded" height={190} />
            </Grid>
          ))}
        </Grid>
      ) : profiles.length === 0 ? (
        <BaseCvDropzone
          seeding={seeding}
          onFilePicked={onFilePicked}
          onOpenDialog={onOpenUpload}
          onLoadSample={onLoadSample}
        />
      ) : (
        <Grid container spacing={2}>
          {profiles.map((profile) => (
            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={profile.id}>
              <ProfileCard
                profile={profile}
                onClick={onOpenJobs}
                onEdit={onEditProfile}
                onNewJob={onNewJob}
                onDelete={onDeleteProfile}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
