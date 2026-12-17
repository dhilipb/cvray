"use client";

import React from "react";
import {
  Box,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import type { CVData } from "@/lib/types";
import { getLayoutSections } from "@/lib/cv/sections";
import { TOKENS } from "@/theme";

/* --------- Constants & Types --------- */

const BUILT_IN_TITLES: Record<string, string> = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  certifications: "Certifications",
  other: "Other",
};

interface SectionLayoutCardProps {
  cv: CVData;
  disabled?: boolean;
  onChange: (cv: CVData) => void;
}

/* --------- SectionLayoutCard Component --------- */

export function SectionLayoutCard({ cv, disabled, onChange }: SectionLayoutCardProps) {
  const sections = getLayoutSections(cv);

  const sectionTitle = (id: string) =>
    cv.sectionLabels?.[id as keyof NonNullable<CVData["sectionLabels"]>] ||
    cv.customSections?.find((s) => s.id === id)?.title ||
    (id === "other" ? cv.other?.label : undefined) ||
    BUILT_IN_TITLES[id] ||
    id;

  const isEmpty = (id: string) => {
    if (id === "summary") return !cv.summary?.trim();
    if (id === "other") return !cv.other?.label?.trim() && !cv.other?.value?.trim();
    if (id === "skills" || id === "experience" || id === "education" || id === "certifications") {
      return !cv[id]?.length;
    }
    const custom = cv.customSections?.find((c) => c.id === id);
    return !custom?.content && !custom?.bulletPoints?.length;
  };

  const saveLayout = (next: { id: string; hidden: boolean }[]) =>
    onChange({
      ...cv,
      sectionsOrder: next.map((s) => s.id),
      hiddenSections: next.filter((s) => s.hidden).map((s) => s.id),
    });

  const move = (i: number, dir: -1 | 1) => {
    const next = [...sections];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    saveLayout(next);
  };

  return (
    <Paper sx={{ p: 2.5, bgcolor: TOKENS.surface1 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
        Section Layout
      </Typography>
      <Typography variant="caption" sx={{ color: TOKENS.inkSecondary }}>
        Reorder or hide sections for this role without affecting your Base CV.
      </Typography>
      <List dense>
        {sections.map((s, i) => (
          <ListItem
            key={s.id}
            divider
            sx={{ opacity: s.hidden ? 0.5 : 1 }}
            secondaryAction={
              <Box>
                <IconButton
                  size="small"
                  aria-label={`Move ${sectionTitle(s.id)} up`}
                  disabled={disabled || i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUpwardIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label={`Move ${sectionTitle(s.id)} down`}
                  disabled={disabled || i === sections.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDownwardIcon fontSize="small" />
                </IconButton>
                <Tooltip title={s.hidden ? "Show section" : "Hide section"}>
                  <IconButton
                    size="small"
                    aria-label={`${s.hidden ? "Show" : "Hide"} ${sectionTitle(s.id)}`}
                    disabled={disabled}
                    onClick={() =>
                      saveLayout(
                        sections.map((x) => (x.id === s.id ? { ...x, hidden: !x.hidden } : x)),
                      )
                    }
                  >
                    {s.hidden ? (
                      <VisibilityOffIcon fontSize="small" />
                    ) : (
                      <VisibilityIcon fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>
              </Box>
            }
          >
            <ListItemText
              primary={sectionTitle(s.id)}
              secondary={isEmpty(s.id) ? "Empty — won't appear" : s.hidden ? "Hidden" : null}
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
