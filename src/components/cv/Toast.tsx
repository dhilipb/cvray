"use client";

import React, { useRef } from "react";
import { Snackbar, Alert } from "@mui/material";

/* --------- Types --------- */
export interface ToastState {
  message: string;
  severity: "success" | "error" | "info";
}

/* --------- Toast Component --------- */
export function Toast({ toast, onClose }: { toast: ToastState | null; onClose: () => void }) {
  // Keep the last toast rendered during the exit animation (avoids an empty info alert)
  const shown = useRef(toast);
  if (toast) shown.current = toast;
  const t = shown.current;
  return (
    <Snackbar
      // New message restarts the auto-hide timer
      key={t?.message}
      open={!!toast}
      autoHideDuration={4000}
      onClose={(_e, reason) => reason !== "clickaway" && onClose()}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    >
      <Alert
        onClose={onClose}
        severity={t?.severity ?? "info"}
        variant="filled"
        sx={{ width: "100%" }}
      >
        {t?.message}
      </Alert>
    </Snackbar>
  );
}
