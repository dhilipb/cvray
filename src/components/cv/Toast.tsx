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
  // Keep the last toast rendered during exit animation and give each new toast object a unique key.
  const shown = useRef(toast);
  const lastRef = useRef<ToastState | null>(null);
  const seqRef = useRef(0);
  if (toast && toast !== lastRef.current) {
    lastRef.current = toast;
    shown.current = toast;
    seqRef.current += 1;
  }
  const t = shown.current;

  return (
    <Snackbar
      key={seqRef.current}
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
