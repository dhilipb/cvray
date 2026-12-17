"use client";

import { useEffect, useState } from "react";

/* --------- Live SSE Hook --------- */

export function useLiveEvents(): { dataVersion: number; liveConnected: boolean } {
  const [dataVersion, setDataVersion] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    let source: EventSource | null = null;
    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed) return;
      source = new EventSource("/api/events");
      source.onopen = () => setLiveConnected(true);
      source.onmessage = (ev) => {
        if (ev.data === "change" || ev.data.includes("change")) {
          setDataVersion((v) => v + 1);
        }
      };
      source.onerror = () => {
        setLiveConnected(false);
        source?.close();
        if (!closed) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
    };
  }, []);

  return { dataVersion, liveConnected };
}
