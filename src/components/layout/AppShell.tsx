"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Box } from "@mui/material";
import { TopNavBar } from "./TopNavBar";
import { TOKENS } from "@/theme";

/* --------- Dynamic CLI Dock (Browser-only xterm.js) --------- */

const CliDock = dynamic(() => import("@/components/terminal/CliDock").then((mod) => mod.CliDock), {
  ssr: false,
});

/* --------- AppShell Component --------- */

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: TOKENS.canvas,
        overflow: "hidden",
      }}
    >
      <TopNavBar />
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          overflow: "hidden",
        }}
      >
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            height: "100%",
            overflowY: "auto",
            bgcolor: TOKENS.canvas,
          }}
        >
          {children}
        </Box>
        <CliDock />
      </Box>
    </Box>
  );
}
