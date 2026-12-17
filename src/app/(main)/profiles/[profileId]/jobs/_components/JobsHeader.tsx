"use client";

import React from "react";
import { Button, IconButton, Stack, Tab, Tabs, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface JobsHeaderProps {
  profileName: string;
  jobCount: number;
  tab: "jobs" | "cv";
  onTabChange: (tab: "jobs" | "cv") => void;
  onBack: () => void;
  onAskAi: () => void;
  onEditCv: () => void;
  onTrackJob: () => void;
}

/* --------- JobsHeader Component --------- */

export function JobsHeader({
  profileName,
  jobCount,
  tab,
  onTabChange,
  onBack,
  onAskAi,
  onEditCv,
  onTrackJob,
}: JobsHeaderProps) {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        gap: 1,
        mb: 2,
        pb: 1,
        borderBottom: `1px solid ${TOKENS.border}`,
        flexWrap: "wrap",
      }}
    >
      <IconButton
        size="small"
        aria-label="Back to workspace"
        onClick={onBack}
        sx={{ color: TOKENS.inkSecondary }}
      >
        <ArrowBackIcon fontSize="small" />
      </IconButton>

      <Typography variant="h6" component="h1" noWrap sx={{ fontWeight: 700, mr: 1 }}>
        {profileName || "Base CV"}
      </Typography>

      <Tabs
        value={tab}
        onChange={(_, v) => onTabChange(v)}
        sx={{ flexGrow: 1, minHeight: 36, "& .MuiTab-root": { minHeight: 36, py: 0 } }}
      >
        <Tab value="jobs" label={`Applications (${jobCount})`} />
        <Tab value="cv" label="Base CV" />
      </Tabs>

      <Stack direction="row" spacing={1}>
        <Button
          size="small"
          variant="outlined"
          startIcon={<AutoAwesomeOutlinedIcon />}
          onClick={onAskAi}
        >
          Ask AI
        </Button>
        <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={onEditCv}>
          Edit Base CV
        </Button>
        <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={onTrackJob}>
          Track Job
        </Button>
      </Stack>
    </Stack>
  );
}
