"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import type { TerminalAgentId, TerminalAgentInfo } from "@/lib/types";
import { AiSettingsDialog } from "./AiSettingsDialog";
import { CliDockCollapsedRail } from "./CliDockCollapsedRail";
import { CliDockHeader } from "./CliDockHeader";
import { CliDockQuickBar } from "./CliDockQuickBar";
import { useTerminal } from "./TerminalContext";
import {
  buildContextPrompt,
  DEFAULT_TERMINAL_AGENTS,
  DOCK_COLORS,
  type TerminalSessionStatus,
} from "./terminalDockTypes";
import { useDockResize } from "./useDockResize";
import { INITIAL_AGENT_STATUSES, INITIAL_RESTART_NONCES, parseAgentsResponse } from "./xtermConfig";
import { XtermInstance } from "./XtermInstance";

/* --------- Component --------- */

export function CliDock() {
  const {
    activeAgent,
    open,
    toggleOpen,
    setSettingsOpen,
    width,
    setWidth,
    pageContext,
    sendCommand,
  } = useTerminal();

  const [agents, setAgents] = useState<TerminalAgentInfo[]>(DEFAULT_TERMINAL_AGENTS);
  const [mountedAgents, setMountedAgents] = useState<TerminalAgentId[]>([]);
  const [restartNonces, setRestartNonces] = useState(INITIAL_RESTART_NONCES);
  const [statuses, setStatuses] = useState(INITIAL_AGENT_STATUSES);

  const { dragging, onMouseDown: handleResizeMouseDown } = useDockResize(setWidth);

  /* --------- Discover Installed CLIs --------- */

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/terminal/agents", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("unavailable"))))
      .then((json: unknown) => {
        const list = parseAgentsResponse(json);
        if (!cancelled && list && list.length > 0) {
          setAgents(list);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  /* --------- Lazy-Mount Active Global Engine --------- */

  useEffect(() => {
    setMountedAgents((prev) => {
      for (let i = 0; i < prev.length; i += 1) {
        if (prev[i] === activeAgent) return prev;
      }
      return [...prev, activeAgent];
    });
  }, [activeAgent]);

  const currentAgent = useMemo(() => {
    for (let i = 0; i < agents.length; i += 1) {
      if (agents[i].id === activeAgent) return agents[i];
    }
    return DEFAULT_TERMINAL_AGENTS[0];
  }, [agents, activeAgent]);

  /* --------- Handlers --------- */

  const handleOpenSettings = useCallback(() => setSettingsOpen(true), [setSettingsOpen]);

  const handleRestart = useCallback(() => {
    setRestartNonces((prev) => ({ ...prev, [activeAgent]: prev[activeAgent] + 1 }));
  }, [activeAgent]);

  const handleInjectContext = useCallback(() => {
    sendCommand(buildContextPrompt(activeAgent, pageContext), { agent: activeAgent, submit: true });
  }, [activeAgent, pageContext, sendCommand]);

  const handleQuickCommand = useCallback(
    (command: string) => sendCommand(command, { agent: activeAgent, submit: true }),
    [activeAgent, sendCommand],
  );

  const handleStatusChange = useCallback((agent: TerminalAgentId, next: TerminalSessionStatus) => {
    setStatuses((prev) => (prev[agent] === next ? prev : { ...prev, [agent]: next }));
  }, []);

  /* --------- Render Mounted Terminals --------- */

  const terminalPanes: React.ReactNode[] = [];
  for (let i = 0; i < mountedAgents.length; i += 1) {
    const id = mountedAgents[i];
    const isActive = id === activeAgent;
    terminalPanes.push(
      <Box key={id} sx={{ display: isActive ? "block" : "none", width: "100%", height: "100%" }}>
        <XtermInstance
          agent={id}
          active={isActive}
          visible={open}
          restartNonce={restartNonces[id]}
          onStatusChange={handleStatusChange}
        />
      </Box>,
    );
  }

  return (
    <>
      <AiSettingsDialog agents={agents} />

      {!open ? (
        <CliDockCollapsedRail
          currentAgent={currentAgent}
          onExpand={toggleOpen}
          onOpenSettings={handleOpenSettings}
        />
      ) : null}

      <Box
        component="aside"
        aria-label="Embedded AI CLI dock"
        sx={{
          display: open ? "flex" : "none",
          position: "relative",
          width,
          minWidth: width,
          height: "100%",
          flexShrink: 0,
          flexDirection: "column",
          bgcolor: DOCK_COLORS.terminal,
          borderLeft: `1px solid ${DOCK_COLORS.border}`,
        }}
      >
        <Box
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize AI dock"
          aria-valuenow={width}
          tabIndex={0}
          onMouseDown={handleResizeMouseDown}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setWidth(width + 24);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setWidth(width - 24);
            }
          }}
          sx={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: -2,
            width: 4,
            cursor: "col-resize",
            zIndex: 10,
            bgcolor: dragging ? DOCK_COLORS.accent : "transparent",
            "&:hover, &:focus-visible": { bgcolor: DOCK_COLORS.accent, outline: "none" },
          }}
        />
        <CliDockHeader
          currentAgent={currentAgent}
          status={statuses[activeAgent]}
          onOpenSettings={handleOpenSettings}
          onInjectContext={handleInjectContext}
          onRestart={handleRestart}
          onCollapse={toggleOpen}
        />
        <CliDockQuickBar
          activeAgent={activeAgent}
          pageContext={pageContext}
          status={statuses[activeAgent]}
          onRunCommand={handleQuickCommand}
        />
        <Box sx={{ flex: 1, minHeight: 0, position: "relative", bgcolor: DOCK_COLORS.terminal }}>
          {terminalPanes}
        </Box>
      </Box>
    </>
  );
}
