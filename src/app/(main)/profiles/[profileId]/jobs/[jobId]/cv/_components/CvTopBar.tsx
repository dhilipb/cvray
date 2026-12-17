"use client";

import React from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import UndoIcon from "@mui/icons-material/Undo";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface CvTopBarProps {
  role: string;
  company: string;
  atsScore: number | null;
  saveStatus: SaveStatus;
  lastUndoLabel: string | null;
  onBack: () => void;
  onOpenTailoring: () => void;
  onRetrySave: () => void;
  onUndo: () => void;
  onReset: () => void;
  onTailorInCli: () => void;
}

/* --------- SaveStatusChip --------- */

function SaveStatusChip({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  const map = {
    saved: {
      label: "Saved",
      icon: <CloudDoneIcon sx={{ fontSize: "14px !important" }} />,
      color: TOKENS.accent,
    },
    unsaved: {
      label: "Unsaved",
      icon: <CloudUploadIcon sx={{ fontSize: "14px !important" }} />,
      color: "#F59E0B",
    },
    saving: { label: "Saving…", icon: <CircularProgress size={11} />, color: TOKENS.inkSecondary },
    error: {
      label: "Retry save",
      icon: <CloudOffIcon sx={{ fontSize: "14px !important" }} />,
      color: "#EF4444",
    },
  };
  const cfg = map[status];

  return (
    <Chip
      size="small"
      variant="outlined"
      icon={cfg.icon}
      label={cfg.label}
      onClick={status === "error" ? onRetry : undefined}
      aria-live="polite"
      sx={{
        height: 24,
        fontSize: "0.72rem",
        color: cfg.color,
        borderColor: TOKENS.border,
        bgcolor: TOKENS.surface2,
        "& .MuiChip-icon": { color: cfg.color },
      }}
    />
  );
}

/* --------- CvTopBar Component --------- */

export function CvTopBar({
  role,
  company,
  atsScore,
  saveStatus,
  lastUndoLabel,
  onBack,
  onOpenTailoring,
  onRetrySave,
  onUndo,
  onReset,
  onTailorInCli,
}: CvTopBarProps) {
  const atsColor =
    atsScore === null
      ? TOKENS.inkSecondary
      : atsScore >= 70
        ? "#10B981"
        : atsScore >= 40
          ? "#F59E0B"
          : "#EF4444";

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        gap: 1.25,
        flexWrap: "wrap",
        px: 2,
        py: 1,
        bgcolor: TOKENS.surface1,
        borderBottom: `1px solid ${TOKENS.border}`,
        flexShrink: 0,
      }}
    >
      <IconButton
        size="small"
        aria-label="Back to applications"
        onClick={onBack}
        sx={{ color: TOKENS.inkSecondary }}
      >
        <ArrowBackIcon fontSize="small" />
      </IconButton>

      <Typography variant="body2" noWrap sx={{ fontWeight: 700, flexGrow: 1, minWidth: 0 }}>
        {role}
        <Box component="span" sx={{ color: TOKENS.inkSecondary, fontWeight: 400 }}>
          {" "}
          @ {company}
        </Box>
      </Typography>

      {atsScore !== null && (
        <Tooltip title="ATS keyword match — open Tailoring tab">
          <Chip
            size="small"
            label={`ATS ${atsScore}%`}
            onClick={onOpenTailoring}
            sx={{
              height: 24,
              fontSize: "0.72rem",
              bgcolor: TOKENS.surface2,
              color: atsColor,
              border: `1px solid ${atsColor}`,
            }}
          />
        </Tooltip>
      )}

      <SaveStatusChip status={saveStatus} onRetry={onRetrySave} />

      <Tooltip title={lastUndoLabel ? `Undo: ${lastUndoLabel} (⌘Z)` : "Nothing to undo"}>
        <span>
          <IconButton size="small" aria-label="Undo" onClick={onUndo} disabled={!lastUndoLabel}>
            <UndoIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Reset to Base CV (undoable)">
        <IconButton size="small" aria-label="Reset to Base CV" onClick={onReset}>
          <RestartAltIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Button
        size="small"
        variant="contained"
        startIcon={<AutoAwesomeOutlinedIcon sx={{ fontSize: "15px !important" }} />}
        onClick={onTailorInCli}
      >
        Tailor with AI
      </Button>
    </Stack>
  );
}
