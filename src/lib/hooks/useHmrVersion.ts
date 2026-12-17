"use client";

import { useEffect, useState } from "react";

/* --------- Types --------- */

interface HotModule {
  hot?: {
    addStatusHandler: (cb: (status: string) => void) => void;
    removeStatusHandler: (cb: (status: string) => void) => void;
  };
}

/* --------- HMR Version Hook --------- */

/** Bumps after every dev hot-update so PDF viewers (which ignore Fast Refresh) can remount. No-op in prod. */
export function useHmrVersion(): number {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const hot = (module as HotModule).hot;
    if (!hot) return;
    const onStatus = (status: string) => {
      if (status === "idle") setVersion((v) => v + 1);
    };
    hot.addStatusHandler(onStatus);
    return () => hot.removeStatusHandler(onStatus);
  }, []);

  return version;
}
