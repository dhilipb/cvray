"use client";

import React from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { TerminalAgentInfo } from "@/lib/types";
import { DOCK_COLORS } from "./terminalDockTypes";

/* --------- Types --------- */

export interface CliDockCollapsedRailProps {
  currentAgent: TerminalAgentInfo;
  onExpand: () => void;
  onOpenSettings: () => void;
}

/* --------- Component --------- */

export function CliDockCollapsedRail({
  currentAgent,
  onExpand,
  onOpenSettings,
}: CliDockCollapsedRailProps) {
  return (
    <Box
      component="aside"
      aria-label="Collapsed AI dock"
      sx={{
        width: 44,
        minWidth: 44,
        height: "100%",
        flexShrink: 0,
        bgcolor: DOCK_COLORS.panel,
        borderLeft: `1px solid ${DOCK_COLORS.border}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        py: 1,
        gap: 1,
      }}
    >
      {/* --------- Expand & AI Toggle --------- */}
      <Tooltip title="Expand AI dock (⌘J)" placement="left" arrow>
        <IconButton
          size="small"
          onClick={onExpand}
          aria-label="Expand AI dock"
          sx={{
            width: 28,
            height: 28,
            borderRadius: "6px",
            color: DOCK_COLORS.muted,
            border: `1px solid ${DOCK_COLORS.border}`,
            "&:hover": {
              bgcolor: DOCK_COLORS.elevated,
              borderColor: DOCK_COLORS.hoverBorder,
              color: DOCK_COLORS.text,
            },
          }}
        >
          <ChevronLeftIcon sx={{ fontSize: 17 }} />
        </IconButton>
      </Tooltip>

      <Divider sx={{ width: 24, borderColor: DOCK_COLORS.border }} />

      <Tooltip title={`Open AI (${currentAgent.label})`} placement="left" arrow>
        <ButtonBase
          onClick={onExpand}
          aria-label={`Open AI (${currentAgent.label})`}
          sx={{
            width: 32,
            py: 1,
            borderRadius: "6px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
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
            }}
          />
          <Typography
            component="span"
            sx={{
              fontSize: 11,
              fontWeight: 700,
              lineHeight: 1,
              color: DOCK_COLORS.text,
              letterSpacing: "0.03em",
            }}
          >
            AI
          </Typography>
        </ButtonBase>
      </Tooltip>

      <Box sx={{ flex: 1 }} />

      {/* --------- Global AI Settings --------- */}
      <Tooltip title="AI CLI settings" placement="left" arrow>
        <IconButton
          size="small"
          onClick={onOpenSettings}
          aria-label="AI CLI settings"
          sx={{
            width: 28,
            height: 28,
            borderRadius: "6px",
            color: DOCK_COLORS.muted,
            border: `1px solid ${DOCK_COLORS.border}`,
            "&:hover": {
              bgcolor: DOCK_COLORS.elevated,
              borderColor: DOCK_COLORS.hoverBorder,
              color: DOCK_COLORS.text,
            },
          }}
        >
          <SettingsOutlinedIcon sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
