"use client";

import React from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { ThemeRegistry } from "@/components/ThemeRegistry";
import { TerminalProvider } from "@/components/terminal/TerminalContext";

/* --------- Component --------- */

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeRegistry>
        <TerminalProvider>{children}</TerminalProvider>
      </ThemeRegistry>
    </AppRouterCacheProvider>
  );
}
