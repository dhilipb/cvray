"use client";

import React from "react";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DataObjectIcon from "@mui/icons-material/DataObject";
import RefreshIcon from "@mui/icons-material/Refresh";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { TerminalAgentInfo } from "@/lib/types";
import { DOCK_COLORS, type TerminalSessionStatus } from "./terminalDockTypes";

/* --------- Types --------- */

export interface CliDockHeaderProps {
  currentAgent: TerminalAgentInfo;
  status: TerminalSessionStatus;
  onOpenSettings: () => void;
  onInjectContext: () => void;
  onRestart: () => void;
  onCollapse: () => void;
}

/* --------- Component --------- */

export function CliDockHeader({
  currentAgent,
  status,
  onOpenSettings,
  onInjectContext,
  onRestart,
  onCollapse,
}: CliDockHeaderProps) {
  const engineTooltip = currentAgent.available
    ? `Change AI engine (${currentAgent.path || currentAgent.command})`
    : `${currentAgent.label} not found on PATH — click to change AI engine`;

  const actionButtonSx = {
    width: 26,
    height: 26,
    borderRadius: "4px",
    color: DOCK_COLORS.muted,
    "&:hover": {
      bgcolor: DOCK_COLORS.elevated,
      color: DOCK_COLORS.text,
    },
  };

  return (
    <Box
      sx={{
        height: 40,
        minHeight: 40,
        bgcolor: DOCK_COLORS.panel,
        borderBottom: `1px solid ${DOCK_COLORS.border}`,
        px: 1.25,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
      }}
    >
      {/* --------- AI Title + Global Engine Badge --------- */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        <Typography
          component="span"
          sx={{
            fontSize: 13,
            fontWeight: 600,
            color: DOCK_COLORS.text,
            letterSpacing: "0.01em",
          }}
        >
          AI
        </Typography>

        <Tooltip title={engineTooltip} placement="bottom" arrow>
          <ButtonBase
            onClick={onOpenSettings}
            aria-label={`AI engine: ${currentAgent.label}`}
            sx={{
              height: 22,
              px: 1,
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              bgcolor: DOCK_COLORS.elevated,
              border: `1px solid ${DOCK_COLORS.border}`,
              "&:hover": {
                borderColor: DOCK_COLORS.hoverBorder,
              },
            }}
          >
            <Box
              component="span"
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                bgcolor: currentAgent.accent,
                opacity: currentAgent.available ? 1 : 0.4,
                flexShrink: 0,
              }}
            />
            <Typography
              component="span"
              sx={{
                fontSize: 11,
                fontWeight: 500,
                lineHeight: 1,
                color: currentAgent.available ? DOCK_COLORS.text : DOCK_COLORS.muted,
                whiteSpace: "nowrap",
              }}
            >
              {currentAgent.label}
            </Typography>
          </ButtonBase>
        </Tooltip>
      </Box>

      {/* --------- Header Actions --------- */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, flexShrink: 0 }}>
        <Tooltip title="Inject page context" placement="bottom" arrow>
          <IconButton
            size="small"
            onClick={onInjectContext}
            aria-label="Inject page context"
            sx={actionButtonSx}
          >
            <DataObjectIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title={`Restart session (${status})`} placement="bottom" arrow>
          <IconButton
            size="small"
            onClick={onRestart}
            aria-label="Restart terminal session"
            sx={actionButtonSx}
          >
            <RefreshIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="AI CLI settings" placement="bottom" arrow>
          <IconButton
            size="small"
            onClick={onOpenSettings}
            aria-label="AI CLI settings"
            sx={actionButtonSx}
          >
            <SettingsOutlinedIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Collapse AI dock (⌘J)" placement="bottom" arrow>
          <IconButton
            size="small"
            onClick={onCollapse}
            aria-label="Collapse AI dock"
            sx={actionButtonSx}
          >
            <ChevronRightIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
