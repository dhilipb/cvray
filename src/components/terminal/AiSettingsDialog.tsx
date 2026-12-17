"use client";

import React from "react";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import type { TerminalAgentId, TerminalAgentInfo } from "@/lib/types";
import { useTerminal } from "./TerminalContext";
import { DOCK_COLORS } from "./terminalDockTypes";

/* --------- Types --------- */

export interface AiSettingsDialogProps {
  agents: TerminalAgentInfo[];
}

const DIALOG_PAPER_SX = {
  bgcolor: DOCK_COLORS.panel,
  backgroundImage: "none",
  boxShadow: "none",
  border: `1px solid ${DOCK_COLORS.border}`,
  borderRadius: "8px",
};

/* --------- Component --------- */

export function AiSettingsDialog({ agents }: AiSettingsDialogProps) {
  const { activeAgent, setActiveAgent, settingsOpen, setSettingsOpen } = useTerminal();
  const handleClose = () => setSettingsOpen(false);
  const handleSelect = (id: TerminalAgentId) => {
    setActiveAgent(id);
    setSettingsOpen(false);
  };

  const rows: React.ReactNode[] = [];
  for (let i = 0; i < agents.length; i += 1) {
    const agent = agents[i];
    const selected = agent.id === activeAgent;
    const detail = agent.available ? agent.path || agent.command : "Not found — shell fallback";

    rows.push(
      <ButtonBase
        key={agent.id}
        role="radio"
        aria-checked={selected}
        onClick={() => handleSelect(agent.id)}
        sx={{
          width: "100%",
          textAlign: "left",
          px: 1.5,
          py: 1.1,
          borderRadius: "6px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.25,
          bgcolor: selected ? DOCK_COLORS.elevated : DOCK_COLORS.canvas,
          border: `1px solid ${selected ? agent.accent : DOCK_COLORS.border}`,
          "&:hover": {
            bgcolor: DOCK_COLORS.elevated,
            borderColor: selected ? agent.accent : DOCK_COLORS.hoverBorder,
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
          {selected ? (
            <CheckCircleIcon sx={{ fontSize: 17, color: agent.accent, flexShrink: 0 }} />
          ) : (
            <RadioButtonUncheckedIcon
              sx={{ fontSize: 17, color: DOCK_COLORS.dimmed, flexShrink: 0 }}
            />
          )}
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <Box
                component="span"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  bgcolor: agent.accent,
                  opacity: agent.available ? 1 : 0.4,
                  flexShrink: 0,
                }}
              />
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: DOCK_COLORS.text }}>
                {agent.label}
              </Typography>
            </Box>
            <Typography
              noWrap
              sx={{ fontSize: 11, fontFamily: "monospace", color: DOCK_COLORS.muted }}
            >
              {detail}
            </Typography>
          </Box>
        </Box>
        <Box
          component="span"
          sx={{
            px: 0.85,
            py: 0.25,
            borderRadius: "4px",
            fontSize: 10,
            fontWeight: 600,
            textTransform: "uppercase",
            flexShrink: 0,
            bgcolor: DOCK_COLORS.panel,
            color: agent.available ? DOCK_COLORS.accent : DOCK_COLORS.muted,
            border: `1px solid ${agent.available ? DOCK_COLORS.accent : DOCK_COLORS.border}`,
          }}
        >
          {agent.available ? "Installed" : "Not found"}
        </Box>
      </ButtonBase>,
    );
  }

  return (
    <Dialog
      open={settingsOpen}
      onClose={handleClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="ai-settings-title"
      slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}
    >
      <DialogTitle
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: `1px solid ${DOCK_COLORS.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography
            id="ai-settings-title"
            sx={{ fontSize: 14, fontWeight: 600, color: DOCK_COLORS.text }}
          >
            AI CLI Engine
          </Typography>
          <Typography sx={{ fontSize: 11, color: DOCK_COLORS.muted }}>
            Global terminal engine used across CVRay
          </Typography>
        </Box>
        <IconButton size="small" onClick={handleClose} aria-label="Close AI settings">
          <CloseIcon sx={{ fontSize: 17, color: DOCK_COLORS.muted }} />
        </IconButton>
      </DialogTitle>
      <DialogContent
        role="radiogroup"
        aria-label="Select global AI CLI engine"
        sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}
      >
        {rows}
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1, borderTop: `1px solid ${DOCK_COLORS.border}` }}>
        <Button
          size="small"
          variant="outlined"
          onClick={handleClose}
          sx={{
            fontSize: 12,
            color: DOCK_COLORS.text,
            borderColor: DOCK_COLORS.border,
            bgcolor: DOCK_COLORS.elevated,
            "&:hover": { borderColor: DOCK_COLORS.hoverBorder, bgcolor: DOCK_COLORS.panel },
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
