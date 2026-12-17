"use client";

import React from "react";
import { Box, Tab, Tabs } from "@mui/material";
import DescriptionIcon from "@mui/icons-material/Description";
import EditIcon from "@mui/icons-material/Edit";
import EditNoteIcon from "@mui/icons-material/EditNote";
import HistoryEduIcon from "@mui/icons-material/HistoryEdu";
import InsightsIcon from "@mui/icons-material/Insights";
import WorkIcon from "@mui/icons-material/Work";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface CvTabsBarProps {
  value: number;
  onChange: (next: number) => void;
}

/* --------- CvTabsBar Component --------- */

export function CvTabsBar({ value, onChange }: CvTabsBarProps) {
  return (
    <Box
      sx={{
        borderBottom: `1px solid ${TOKENS.border}`,
        px: 2,
        bgcolor: TOKENS.surface1,
        flexShrink: 0,
      }}
    >
      <Tabs
        value={value}
        onChange={(_, v: number) => onChange(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ minHeight: 40, "& .MuiTab-root": { minHeight: 40, py: 0.75, fontSize: "0.78rem" } }}
      >
        <Tab
          icon={<DescriptionIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Tailored CV"
        />
        <Tab
          icon={<EditIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Cover Letter"
        />
        <Tab
          icon={<InsightsIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Tailoring"
        />
        <Tab
          icon={<EditNoteIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Edit CV"
        />
        <Tab
          icon={<WorkIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Job Details"
        />
        <Tab
          icon={<HistoryEduIcon sx={{ fontSize: "1rem" }} />}
          iconPosition="start"
          label="Original CV"
        />
      </Tabs>
    </Box>
  );
}
