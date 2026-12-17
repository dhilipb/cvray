"use client";

import React, { useRef } from "react";
import Box from "@mui/material/Box";
import type { TerminalAgentId } from "@/lib/types";
import { DOCK_COLORS, type TerminalSessionStatus } from "./terminalDockTypes";
import { useXtermSession } from "./useXtermSession";

/* --------- Types --------- */

export interface XtermInstanceProps {
  agent: TerminalAgentId;
  active: boolean;
  visible: boolean;
  restartNonce: number;
  onStatusChange: (agent: TerminalAgentId, status: TerminalSessionStatus) => void;
}

/* --------- Component --------- */

export function XtermInstance({
  agent,
  active,
  visible,
  restartNonce,
  onStatusChange,
}: XtermInstanceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useXtermSession({ containerRef, agent, active, visible, restartNonce, onStatusChange });

  return (
    <Box
      ref={containerRef}
      sx={{
        width: "100%",
        height: "100%",
        bgcolor: DOCK_COLORS.terminal,
        overflow: "hidden",
        px: 1,
        py: 0.75,
        boxSizing: "border-box",
        "& .xterm": { height: "100%" },
        "& .xterm-viewport": { bgcolor: `${DOCK_COLORS.terminal} !important` },
      }}
    />
  );
}
