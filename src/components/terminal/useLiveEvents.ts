"use client";

import { useEffect, useState } from "react";

/* --------- Constants --------- */

const INITIAL_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

/* --------- Live SSE Hook --------- */

export function useLiveEvents(): { dataVersion: number; liveConnected: boolean } {
  const [dataVersion, setDataVersion] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    let source: EventSource | null = null;
    let closed = false;
    let hadConnectedOnce = false;
    let wasDisconnected = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };

    const scheduleReconnect = () => {
      if (closed || (typeof navigator !== "undefined" && !navigator.onLine)) return;
      clearTimer();
      const base = Math.min(MAX_BACKOFF_MS, INITIAL_BACKOFF_MS * Math.pow(2, attempt));
      const jitter = Math.floor(Math.random() * 400);
      attempt = Math.min(attempt + 1, 6);
      reconnectTimer = setTimeout(connect, base + jitter);
    };

    const connect = () => {
      if (closed) return;
      clearTimer();
      if (source) {
        source.onopen = null;
        source.onmessage = null;
        source.onerror = null;
        source.close();
      }
      source = new EventSource("/api/events");
      source.onopen = () => {
        attempt = 0;
        setLiveConnected(true);
        if (hadConnectedOnce && wasDisconnected) {
          // Catch up on any store edits made while disconnected.
          setDataVersion((v) => v + 1);
        }
        hadConnectedOnce = true;
        wasDisconnected = false;
      };
      source.onmessage = (ev) => {
        if (ev.data === "change" || String(ev.data).includes("change")) {
          setDataVersion((v) => v + 1);
        }
      };
      source.onerror = () => {
        setLiveConnected(false);
        wasDisconnected = true;
        if (source) {
          source.onopen = null;
          source.onmessage = null;
          source.onerror = null;
          source.close();
          source = null;
        }
        scheduleReconnect();
      };
    };

    const onOnline = () => {
      attempt = 0;
      connect();
    };
    const onOffline = () => {
      clearTimer();
      setLiveConnected(false);
      wasDisconnected = true;
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    connect();

    return () => {
      closed = true;
      clearTimer();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (source) {
        source.onopen = null;
        source.onmessage = null;
        source.onerror = null;
        source.close();
      }
    };
  }, []);

  return { dataVersion, liveConnected };
}
