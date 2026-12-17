"use client";

import React from "react";
import { Button, Tab, Tabs } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { TOKENS } from "@/theme";
import { PageHeader } from "@/components/layout/Page";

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
    <>
      <PageHeader
        eyebrow="Base CV"
        title={profileName || "Base CV"}
        onBack={onBack}
        backLabel="Back to workspace"
        actions={
          <>
            <Button variant="outlined" startIcon={<AutoAwesomeOutlinedIcon />} onClick={onAskAi}>
              Ask AI
            </Button>
            <Button variant="outlined" startIcon={<EditOutlinedIcon />} onClick={onEditCv}>
              Edit Base CV
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={onTrackJob}>
              Track job
            </Button>
          </>
        }
      />
      <Tabs
        value={tab}
        onChange={(_, v) => onTabChange(v)}
        sx={{
          mt: -2,
          mb: tab === "cv" ? 0 : 2,
          mx: -2,
          px: 1,
          flexShrink: 0,
          borderBottom: `1px solid ${TOKENS.border}`,
        }}
      >
        <Tab value="cv" label="Base CV" />
        <Tab value="jobs" label={`Applications · ${jobCount}`} />
      </Tabs>
    </>
  );
}
