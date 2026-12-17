"use client";

import React from "react";
import { Box, Button, CardActions, IconButton, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditIcon from "@mui/icons-material/Edit";
import WorkOutlineIcon from "@mui/icons-material/WorkOutlined";
import { TOKENS } from "@/theme";
import type { ProfileWithCount } from "./profileCardUtils";

/* --------- Types --------- */

interface ProfileCardActionsProps {
  profile: ProfileWithCount;
  jobCount: number;
  onClick: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (profile: ProfileWithCount) => void;
  onNewJob?: (profile: ProfileWithCount) => void;
}

/* --------- ProfileCardActions Component --------- */

export function ProfileCardActions({
  profile,
  jobCount,
  onClick,
  onEdit,
  onDelete,
  onNewJob,
}: ProfileCardActionsProps) {
  return (
    <CardActions
      sx={{ px: 1.5, py: 1, justifyContent: "space-between", flexWrap: "wrap", gap: 0.5 }}
    >
      <Button
        size="small"
        variant="text"
        startIcon={<WorkOutlineIcon sx={{ fontSize: "15px !important" }} />}
        onClick={() => onClick(profile.id)}
        sx={{ color: TOKENS.inkPrimary, fontSize: "0.75rem", px: 1 }}
      >
        Applications ({jobCount})
      </Button>

      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        {onNewJob && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddIcon sx={{ fontSize: "14px !important" }} />}
            onClick={() => onNewJob(profile)}
            sx={{ fontSize: "0.73rem", px: 1, py: 0.25, color: TOKENS.accent }}
          >
            New Job
          </Button>
        )}
        <Button
          size="small"
          variant="outlined"
          startIcon={<EditIcon sx={{ fontSize: "13px !important" }} />}
          onClick={() => onEdit(profile.id)}
          sx={{ fontSize: "0.73rem", px: 1, py: 0.25, color: TOKENS.inkPrimary }}
        >
          Edit Base CV
        </Button>
        <Tooltip title="Delete Base CV">
          <IconButton
            size="small"
            aria-label={`Delete profile ${profile.name}`}
            onClick={() => onDelete(profile)}
            sx={{ color: TOKENS.inkMuted, "&:hover": { color: "error.main" } }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </CardActions>
  );
}
