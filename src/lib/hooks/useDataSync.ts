"use client";

import { useEffect, useRef } from "react";
import { useLiveSync } from "@/components/terminal/TerminalContext";

/* --------- Live Store Refresh Hook --------- */

/** Re-runs callback whenever the local data/ store changes (e.g. from the embedded CLI). */
export function useDataSync(onChange: () => void): void {
  const { dataVersion } = useLiveSync();
  const lastVersionRef = useRef(dataVersion);
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    if (dataVersion === lastVersionRef.current) return;
    lastVersionRef.current = dataVersion;
    cbRef.current();
  }, [dataVersion]);
}
