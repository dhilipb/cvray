"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Button, IconButton, Tooltip, Typography } from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { TOKENS } from "@/theme";
import { LiveStatusPill } from "./LiveStatusPill";

/* --------- Constants & Helpers --------- */

const NAV_ITEMS = [
  { label: "Workspace", href: "/" },
  { label: "Applications", href: "/applications" },
  { label: "Quick CV", href: "/cv" },
] as const;

const KBD_SX = {
  ml: 1,
  px: 0.6,
  py: 0.15,
  fontSize: "0.68rem",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  color: TOKENS.inkMuted,
  bgcolor: TOKENS.canvas,
  border: `1px solid ${TOKENS.border}`,
  borderRadius: "4px",
  lineHeight: 1.2,
};

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname.startsWith("/profiles");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* --------- TopNavBar Component --------- */

export function TopNavBar() {
  const pathname = usePathname() ?? "/";
  const { open, toggleOpen, setSettingsOpen, liveConnected } = useTerminal();

  return (
    <Box
      component="header"
      sx={{
        height: 48,
        minHeight: 48,
        px: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        bgcolor: TOKENS.surface1,
        borderBottom: `1px solid ${TOKENS.border}`,
        flexShrink: 0,
        gap: 2,
      }}
    >
      {/* Left: Brand + Primary Nav */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2.5, minWidth: 0 }}>
        <Box
          component={Link}
          href="/"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            textDecoration: "none",
            color: TOKENS.inkPrimary,
            borderRadius: 1,
            px: 0.5,
            py: 0.25,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 24 24"
            aria-hidden="true"
            sx={{ width: 20, height: 20, flexShrink: 0 }}
          >
            <rect x="2" y="2" width="20" height="20" rx="4" fill={TOKENS.accent} />
            <path d="M7 8h10v2.2H9.4v3.6H17V16H7V8z" fill={TOKENS.accentInk} />
          </Box>
          <Typography
            variant="subtitle1"
            sx={{
              fontFamily: '"Outfit", sans-serif',
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: 1,
            }}
          >
            CVRay
          </Typography>
        </Box>

        <Box component="nav" aria-label="Main navigation" sx={{ display: "flex", gap: 0.5 }}>
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            return (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                size="small"
                sx={{
                  px: 1.25,
                  py: 0.5,
                  minWidth: 0,
                  fontSize: "0.8125rem",
                  fontWeight: active ? 600 : 500,
                  color: active ? TOKENS.inkPrimary : TOKENS.inkSecondary,
                  bgcolor: active ? TOKENS.surface2 : "transparent",
                  border: `1px solid ${active ? TOKENS.border : "transparent"}`,
                  "&:hover": { bgcolor: TOKENS.surface2, color: TOKENS.inkPrimary },
                }}
              >
                {item.label}
              </Button>
            );
          })}
        </Box>
      </Box>

      {/* Right: Sync Status + Global AI CLI Settings + AI Dock Toggle */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
        <LiveStatusPill connected={liveConnected} />

        <Tooltip title="AI CLI Settings">
          <IconButton
            size="small"
            aria-label="AI CLI Settings"
            onClick={() => setSettingsOpen(true)}
            sx={{
              color: TOKENS.inkSecondary,
              border: `1px solid ${TOKENS.border}`,
              bgcolor: TOKENS.surface2,
              p: 0.625,
              "&:hover": { color: TOKENS.inkPrimary, borderColor: TOKENS.borderHover },
            }}
          >
            <SettingsOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Button
          size="small"
          onClick={toggleOpen}
          aria-pressed={open}
          startIcon={<AutoAwesomeOutlinedIcon sx={{ fontSize: "15px !important" }} />}
          sx={{
            px: 1.25,
            py: 0.375,
            fontSize: "0.78rem",
            color: open ? TOKENS.inkPrimary : TOKENS.inkSecondary,
            bgcolor: open ? TOKENS.surface2 : "transparent",
            border: `1px solid ${open ? TOKENS.accent : TOKENS.border}`,
            "&:hover": {
              bgcolor: TOKENS.surface2,
              borderColor: open ? TOKENS.accent : TOKENS.borderHover,
            },
          }}
        >
          <span>AI</span>
          <Box component="kbd" sx={KBD_SX}>
            ⌘J
          </Box>
        </Button>
      </Box>
    </Box>
  );
}
