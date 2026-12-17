"use client";

import { useEffect, useRef } from "react";
import { useTerminal } from "@/components/terminal/TerminalContext";

/* --------- Live Store Refresh Hook --------- */

/** Re-runs callback whenever the local data/ store changes (e.g. from the embedded CLI). */
export function useDataSync(onChange: () => void): void {
  const { dataVersion } = useTerminal();
  const initialRef = useRef(true);
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    if (initialRef.current) {
      initialRef.current = false;
      return;
    }
    cbRef.current();
  }, [dataVersion]);
}
