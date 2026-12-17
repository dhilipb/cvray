"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Box, ButtonBase } from "@mui/material";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { MONO, TOKENS } from "@/theme";
import { LiveStatusPill } from "./LiveStatusPill";

/* --------- StatusBar Component --------- */

export function StatusBar() {
  const pathname = usePathname() ?? "/";
  const { open, toggleOpen, liveConnected, pageContext } = useTerminal();

  const breadcrumbParts: string[] = [];
  if (pageContext?.profileName) breadcrumbParts.push(pageContext.profileName);
  if (pageContext?.jobRole && pageContext?.jobCompany) {
    breadcrumbParts.push(`${pageContext.jobRole} @ ${pageContext.jobCompany}`);
  }
  const locationLabel = breadcrumbParts.length > 0 ? breadcrumbParts.join(" / ") : pathname;

  return (
    <Box
      component="footer"
      sx={{
        height: 22,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        gap: 2,
        px: 1.25,
        fontFamily: MONO,
        fontSize: "0.68rem",
        color: TOKENS.inkSecondary,
        bgcolor: TOKENS.surface1,
        borderTop: `1px solid ${TOKENS.border}`,
      }}
    >
      <LiveStatusPill connected={liveConnected} />
      <Box
        component="span"
        title={pathname}
        sx={{
          color: TOKENS.inkMuted,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          minWidth: 0,
        }}
      >
        {locationLabel}
      </Box>
      <Box sx={{ flex: 1 }} />
      <ButtonBase
        onClick={toggleOpen}
        aria-pressed={open}
        sx={{
          px: 0.75,
          height: "100%",
          flexShrink: 0,
          fontSize: "inherit",
          fontFamily: "inherit",
          color: open ? TOKENS.accent : "inherit",
          "&:hover": { bgcolor: TOKENS.accentFaint, color: TOKENS.inkPrimary },
        }}
      >
        AI dock {open ? "on" : "off"} · ⌘J
      </ButtonBase>
    </Box>
  );
}
