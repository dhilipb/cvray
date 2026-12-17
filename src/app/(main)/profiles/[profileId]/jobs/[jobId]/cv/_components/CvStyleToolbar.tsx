"use client";

import React from "react";
import { Box, Button, FormControl, MenuItem, Select, Typography } from "@mui/material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import HistoryEduIcon from "@mui/icons-material/HistoryEdu";
import CropFreeIcon from "@mui/icons-material/CropFree";
import BusinessCenterIcon from "@mui/icons-material/BusinessCenter";
import ColorLensIcon from "@mui/icons-material/ColorLens";
import { COLOR_THEMES, type ThemeId } from "@/components/cv/templates/themes";
import { TOKENS } from "@/theme";

/* --------- Templates --------- */

export const CV_TEMPLATES = {
  modern: { id: "modern", name: "Modern", icon: HistoryEduIcon },
  minimalist: { id: "minimalist", name: "Minimalist", icon: CropFreeIcon },
  professional: { id: "professional", name: "Professional", icon: BusinessCenterIcon },
  creative: { id: "creative", name: "Creative", icon: ColorLensIcon },
} as const;

export type TemplateId = keyof typeof CV_TEMPLATES;

/* --------- Types --------- */

interface CvStyleToolbarProps {
  templateId: TemplateId;
  themeId: ThemeId;
  downloading: boolean;
  downloadLabel: string;
  onTemplateChange: (id: TemplateId) => void;
  onThemeChange: (id: ThemeId) => void;
  onDownload: () => void;
}

/* --------- CvStyleToolbar Component --------- */

export function CvStyleToolbar({
  templateId,
  themeId,
  downloading,
  downloadLabel,
  onTemplateChange,
  onThemeChange,
  onDownload,
}: CvStyleToolbarProps) {
  return (
    <Box
      sx={{
        px: 2,
        py: 1,
        borderBottom: `1px solid ${TOKENS.border}`,
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        justifyContent: "space-between",
        alignItems: "center",
        bgcolor: TOKENS.surface1,
        flexShrink: 0,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Typography variant="caption" sx={{ color: TOKENS.inkMuted, fontWeight: 700 }}>
          TEMPLATE
        </Typography>
        <FormControl size="small" sx={{ minWidth: 165 }}>
          <Select
            value={templateId}
            slotProps={{ input: { "aria-label": "Template" } }}
            onChange={(e) => onTemplateChange(e.target.value as TemplateId)}
            sx={{
              fontSize: "0.82rem",
              fontWeight: 600,
              "& .MuiSelect-select": { display: "flex", alignItems: "center", gap: 1, py: 0.5 },
            }}
          >
            {Object.values(CV_TEMPLATES).map((tmpl) => (
              <MenuItem
                key={tmpl.id}
                value={tmpl.id}
                sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "0.82rem" }}
              >
                <tmpl.icon sx={{ fontSize: "1rem", color: TOKENS.inkSecondary }} />
                {tmpl.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box sx={{ width: "1px", height: 18, bgcolor: TOKENS.border }} />

        <Typography variant="caption" sx={{ color: TOKENS.inkMuted, fontWeight: 700 }}>
          COLOR
        </Typography>
        <Box
          role="radiogroup"
          aria-label="Color theme"
          sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
        >
          {Object.entries(COLOR_THEMES).map(([id, palette]) => {
            const name = id.charAt(0).toUpperCase() + id.slice(1);
            const selected = themeId === id;
            return (
              <Box
                key={id}
                component="button"
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={name}
                title={name}
                onClick={() => onThemeChange(id as ThemeId)}
                sx={{
                  p: 0,
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  bgcolor: palette.primary,
                  cursor: "pointer",
                  border: selected
                    ? `2px solid ${TOKENS.inkPrimary}`
                    : `1px solid ${TOKENS.border}`,
                  outline: selected ? `1px solid ${palette.primary}` : "none",
                }}
              />
            );
          })}
        </Box>
      </Box>

      <Button
        variant="contained"
        size="small"
        startIcon={<FileDownloadIcon sx={{ fontSize: "16px !important" }} />}
        disabled={downloading}
        onClick={onDownload}
      >
        {downloading ? "Preparing..." : downloadLabel}
      </Button>
    </Box>
  );
}
