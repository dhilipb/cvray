"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, ButtonBase, Tooltip } from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";
import SpaceDashboardOutlinedIcon from "@mui/icons-material/SpaceDashboardOutlined";
import WorkOutlineIcon from "@mui/icons-material/WorkOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { TOKENS } from "@/theme";

/* --------- Constants & Helpers --------- */

const NAV_ITEMS: { label: string; href: string; icon: SvgIconComponent }[] = [
  { label: "Base CV", href: "/my-cv", icon: DescriptionOutlinedIcon },
  { label: "Overview", href: "/", icon: SpaceDashboardOutlinedIcon },
  { label: "Applications", href: "/applications", icon: WorkOutlineIcon },
];

// A profile's page (/profiles/:id/jobs) and editor open on its Base CV; tailored job CVs are applications.
const PROFILE_PAGE = /^\/profiles\/[^/]+\/(jobs|edit)\/?$/;
const JOB_PAGE = /^\/profiles\/[^/]+\/jobs\/[^/]+/;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/my-cv") return pathname === href || PROFILE_PAGE.test(pathname);
  if (href === "/applications") return pathname.startsWith(href) || JOB_PAGE.test(pathname);
  return pathname === "/" || pathname === "/profiles";
}

/* --------- ActivityItem --------- */

interface ActivityItemProps {
  label: string;
  icon: SvgIconComponent;
  active?: boolean;
  href?: string;
  onClick?: () => void;
}

function ActivityItem({ label, icon: Icon, active = false, href, onClick }: ActivityItemProps) {
  const linkProps = href ? { component: Link, href } : { onClick };
  return (
    <Tooltip title={label} placement="right">
      <ButtonBase
        {...linkProps}
        aria-current={href && active ? "page" : undefined}
        aria-pressed={href ? undefined : active}
        aria-label={label}
        sx={{
          width: 44,
          height: 44,
          color: active ? TOKENS.inkPrimary : TOKENS.inkMuted,
          // Left edge marker, as in an IDE activity bar.
          boxShadow: active ? `inset 2px 0 0 ${TOKENS.accent}` : "none",
          "&:hover": { color: TOKENS.inkPrimary },
          "&.Mui-focusVisible": { outline: `1px solid ${TOKENS.accent}`, outlineOffset: -3 },
        }}
      >
        <Icon sx={{ fontSize: 21 }} />
      </ButtonBase>
    </Tooltip>
  );
}

/* --------- SideNav (Activity Bar) --------- */

export function SideNav() {
  const pathname = usePathname() ?? "/";
  const { open, toggleOpen, setSettingsOpen } = useTerminal();

  return (
    <Box
      component="nav"
      aria-label="Main navigation"
      sx={{
        width: 44,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        bgcolor: TOKENS.canvas,
        borderRight: `1px solid ${TOKENS.border}`,
      }}
    >
      <Box
        component={Link}
        href="/"
        aria-label="CVRay home"
        sx={{ width: 44, height: 40, display: "grid", placeItems: "center" }}
      >
        <Box component="svg" viewBox="0 0 24 24" aria-hidden="true" sx={{ width: 20, height: 20 }}>
          <rect x="1" y="1" width="22" height="22" rx="3" fill={TOKENS.accent} />
          <path
            d="M15 8.5a5 5 0 1 0 0 7"
            fill="none"
            stroke={TOKENS.accentInk}
            strokeWidth="2.6"
            strokeLinecap="square"
          />
        </Box>
      </Box>

      {NAV_ITEMS.map((item) => (
        <ActivityItem
          key={item.href}
          label={item.label}
          href={item.href}
          icon={item.icon}
          active={isRouteActive(pathname, item.href)}
        />
      ))}

      <Box sx={{ flex: 1 }} />

      <ActivityItem
        label="AI assistant (⌘J)"
        icon={AutoAwesomeOutlinedIcon}
        active={open}
        onClick={toggleOpen}
      />
      <ActivityItem
        label="AI settings"
        icon={SettingsOutlinedIcon}
        onClick={() => setSettingsOpen(true)}
      />
    </Box>
  );
}
