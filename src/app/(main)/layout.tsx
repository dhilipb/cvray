"use client";

import React from "react";
import { Box, AppBar, Toolbar, Typography } from "@mui/material";
import { UserMenu } from "@/components/auth/UserMenu";
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Match the /cv segment exactly; ids may contain "cv" as a substring
  const isWide = /\/(edit|jobs)$/.test(pathname ?? "");
  const isFullWidth = /\/cv(\/|$)/.test(pathname ?? "");

  return (
    <Box
      sx={{
        display: "flex",
        height: isFullWidth ? "100vh" : "auto",
        minHeight: "100vh",
        bgcolor: "background.default",
        flexDirection: "column",
        overflow: isFullWidth ? "hidden" : "auto",
      }}
    >
      {!isFullWidth && (
        <AppBar
          position="fixed"
          sx={{
            bgcolor: "background.default",
            boxShadow: "none",
            borderBottom: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <Toolbar variant="dense">
            <Typography
              variant="h5"
              noWrap
              component={Link}
              href="/profiles"
              sx={{
                textDecoration: "none",
                fontWeight: 800,
                color: "primary.main",
                mr: 2,
              }}
            >
              CVRay
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <UserMenu />
          </Toolbar>
        </AppBar>
      )}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: isFullWidth ? "flex" : "block",
          flexDirection: "column",
          // px/pb, not p: a responsive `p` media rule would override `pt` and slide content under the AppBar
          px: isFullWidth ? 0 : isWide ? { xs: 1, sm: 1.5 } : { xs: 1.5, sm: 2 },
          pb: isFullWidth ? 0 : isWide ? { xs: 1, sm: 1.5 } : { xs: 1.5, sm: 2 },
          pt: isFullWidth ? 0 : 7, // Offset for the fixed AppBar only if it's shown
          maxWidth: isFullWidth || isWide ? "100%" : "1200px",
          width: "100%",
          mx: "auto",
          overflow: isFullWidth ? "hidden" : "visible",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
