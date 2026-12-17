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
        px: 1.5,
        py: 0.5,
        minHeight: 40,
        bgcolor: TOKENS.canvas,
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
        <Typography variant="subtitle2" component="h1" noWrap>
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
              fontSize: "0.68rem",
              bgcolor: "rgba(251, 191, 36, 0.12)",
              color: "#FBBF24",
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
        >
          <ToggleButton value="preview">Preview</ToggleButton>
          <ToggleButton value="edit">Edit form</ToggleButton>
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
