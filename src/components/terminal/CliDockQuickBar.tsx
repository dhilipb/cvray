"use client";

import React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { TerminalAgentId } from "@/lib/types";
import type { PageContextInput } from "./TerminalContext";
import { buildQuickActions, DOCK_COLORS, type TerminalSessionStatus } from "./terminalDockTypes";

/* --------- Types --------- */

export interface CliDockQuickBarProps {
  activeAgent: TerminalAgentId;
  pageContext: PageContextInput | null;
  status: TerminalSessionStatus;
  onRunCommand: (command: string) => void;
}

/* --------- Helpers --------- */

function getStatusColor(status: TerminalSessionStatus): string {
  if (status === "connected") return DOCK_COLORS.emerald;
  if (status === "connecting") return DOCK_COLORS.claude;
  return DOCK_COLORS.dimmed;
}

/* --------- Component --------- */

export function CliDockQuickBar({
  activeAgent,
  pageContext,
  status,
  onRunCommand,
}: CliDockQuickBarProps) {
  const actions = buildQuickActions(activeAgent, pageContext);
  const buttons: React.ReactNode[] = [];

  for (let i = 0; i < actions.length; i += 1) {
    const action = actions[i];
    const isEmphasis = Boolean(action.emphasis);
    buttons.push(
      <Tooltip key={action.id} title={action.command} placement="bottom" arrow>
        <Button
          size="small"
          variant="outlined"
          onClick={() => onRunCommand(action.command)}
          sx={{
            height: 22,
            minWidth: 0,
            px: 1,
            py: 0,
            fontSize: 11,
            fontWeight: 500,
            lineHeight: 1,
            borderRadius: "4px",
            whiteSpace: "nowrap",
            flexShrink: 0,
            bgcolor: DOCK_COLORS.elevated,
            color: isEmphasis ? DOCK_COLORS.emerald : DOCK_COLORS.text,
            borderColor: isEmphasis ? DOCK_COLORS.emerald : DOCK_COLORS.border,
            "&:hover": {
              bgcolor: DOCK_COLORS.panel,
              borderColor: isEmphasis ? DOCK_COLORS.emerald : DOCK_COLORS.hoverBorder,
            },
          }}
        >
          {action.label}
        </Button>
      </Tooltip>,
    );
  }

  return (
    <Box
      sx={{
        height: 32,
        minHeight: 32,
        bgcolor: DOCK_COLORS.canvas,
        borderBottom: `1px solid ${DOCK_COLORS.border}`,
        px: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        overflow: "hidden",
      }}
    >
      {/* --------- Quick Action Buttons --------- */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          minWidth: 0,
          overflowX: "auto",
        }}
      >
        {buttons}
      </Box>

      {/* --------- Session Status Pill --------- */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
        <Box
          component="span"
          sx={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            bgcolor: getStatusColor(status),
          }}
        />
        <Typography
          component="span"
          sx={{
            fontSize: 10,
            fontWeight: 500,
            color: DOCK_COLORS.muted,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {status}
        </Typography>
      </Box>
    </Box>
  );
}
