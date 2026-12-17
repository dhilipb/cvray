"use client";

import React from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface EditProfileHeaderProps {
  profileName: string;
  dirty: boolean;
  view: "preview" | "edit";
  onViewChange: (view: "preview" | "edit") => void;
  onBack: () => void;
  onAskAi: () => void;
}

/* --------- EditProfileHeader Component --------- */

export function EditProfileHeader({
  profileName,
  dirty,
  view,
  onViewChange,
  onBack,
  onAskAi,
}: EditProfileHeaderProps) {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        px: 2,
        py: 1,
        bgcolor: TOKENS.surface1,
        borderBottom: `1px solid ${TOKENS.border}`,
        flexWrap: "wrap",
        flexShrink: 0,
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
        <IconButton
          size="small"
          onClick={onBack}
          aria-label="Back to applications"
          sx={{ color: TOKENS.inkSecondary }}
        >
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <Typography variant="subtitle1" component="h1" noWrap sx={{ fontWeight: 700 }}>
          Edit Base CV
          {profileName && (
            <Box component="span" sx={{ color: TOKENS.inkSecondary, fontWeight: 400 }}>
              {" "}
              · {profileName}
            </Box>
          )}
        </Typography>
        {dirty && (
          <Chip
            size="small"
            label="Unsaved"
            sx={{
              height: 20,
              fontSize: "0.7rem",
              bgcolor: TOKENS.surface2,
              color: "#F59E0B",
              border: "1px solid #F59E0B",
            }}
          />
        )}
      </Stack>

      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={view}
          onChange={(_, v) => v && onViewChange(v)}
          sx={{
            "& .MuiToggleButton-root": {
              py: 0.375,
              px: 1.25,
              fontSize: "0.75rem",
              textTransform: "none",
              borderColor: TOKENS.border,
            },
          }}
        >
          <ToggleButton value="preview">Preview</ToggleButton>
          <ToggleButton value="edit">Edit Form</ToggleButton>
        </ToggleButtonGroup>

        <Button
          size="small"
          variant="contained"
          startIcon={<AutoAwesomeOutlinedIcon />}
          onClick={onAskAi}
        >
          Refine in AI
        </Button>
      </Stack>
    </Stack>
  );
}
