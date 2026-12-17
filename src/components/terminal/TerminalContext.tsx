"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { TerminalAgentId } from "@/lib/types";
import type {
  PageContextInput,
  SendCommandOptions,
  TerminalContextValue,
} from "./terminalDockTypes";
import { useLiveEvents } from "./useLiveEvents";

export type { PageContextInput, SendCommandOptions, TerminalContextValue };

/* --------- Constants --------- */

const DEFAULT_WIDTH = 420;
const MIN_WIDTH = 300;
const MAX_WIDTH = 760;

const TerminalContext = createContext<TerminalContextValue | null>(null);

/* --------- Provider Component --------- */

export function TerminalProvider({ children }: { children: React.ReactNode }) {
  const [activeAgent, setActiveAgentState] = useState<TerminalAgentId>("claude");
  const [open, setOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [width, setWidthState] = useState(DEFAULT_WIDTH);
  const [pageContext, setPageContext] = useState<PageContextInput | null>(null);
  const { dataVersion, liveConnected } = useLiveEvents();

  const sendersRef = useRef<Map<TerminalAgentId, (data: string) => void>>(new Map());
  const pendingRef = useRef<Map<TerminalAgentId, string[]>>(new Map());
  const lastCtxKeyRef = useRef<string>("");

  /* --------- Hydrate Global AI Setting --------- */
  useEffect(() => {
    let active = true;
    void fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { settings?: { aiAgent?: TerminalAgentId } } | null) => {
        if (active && data?.settings?.aiAgent) {
          setActiveAgentState(data.settings.aiAgent);
        }
      })
      .catch(() => {
        // Fallback to default agent
      });
    return () => {
      active = false;
    };
  }, []);

  const setActiveAgent = useCallback((agent: TerminalAgentId) => {
    setActiveAgentState(agent);
    void fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aiAgent: agent }),
    }).catch(() => {
      // Best-effort persistence
    });
  }, []);

  const setWidth = useCallback((next: number) => {
    const clamped = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(next)));
    setWidthState(clamped);
  }, []);

  const toggleOpen = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  /* --------- Keyboard Shortcut (Cmd/Ctrl + J) --------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* --------- Sender Registration & Command Dispatch --------- */
  const registerSender = useCallback((agent: TerminalAgentId, sender: (data: string) => void) => {
    sendersRef.current.set(agent, sender);
    const queued = pendingRef.current.get(agent);
    if (queued && queued.length > 0) {
      for (let i = 0; i < queued.length; i += 1) {
        sender(queued[i]);
      }
      pendingRef.current.delete(agent);
    }
    return () => {
      if (sendersRef.current.get(agent) === sender) {
        sendersRef.current.delete(agent);
      }
    };
  }, []);

  const sendCommand = useCallback(
    (text: string, options?: SendCommandOptions) => {
      const target = options?.agent ?? activeAgent;
      const submit = options?.submit ?? true;
      const payload = submit ? `${text}\r` : text;
      setOpen(true);
      if (options?.agent) {
        setActiveAgent(options.agent);
      }
      const sender = sendersRef.current.get(target);
      if (sender) {
        sender(payload);
      } else {
        const list = pendingRef.current.get(target) ?? [];
        list.push(payload);
        pendingRef.current.set(target, list);
      }
    },
    [activeAgent, setActiveAgent],
  );

  /* --------- Page Context Sync --------- */
  const updatePageContext = useCallback((ctx: PageContextInput) => {
    const key = JSON.stringify(ctx);
    if (key === lastCtxKeyRef.current) return;
    lastCtxKeyRef.current = key;
    setPageContext(ctx);
    void fetch("/api/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: key,
    }).catch(() => {
      // Context sync is best-effort
    });
  }, []);

  return (
    <TerminalContext.Provider
      value={{
        activeAgent,
        setActiveAgent,
        open,
        setOpen,
        toggleOpen,
        settingsOpen,
        setSettingsOpen,
        width,
        setWidth,
        sendCommand,
        registerSender,
        pageContext,
        updatePageContext,
        dataVersion,
        liveConnected,
      }}
    >
      {children}
    </TerminalContext.Provider>
  );
}

/* --------- Hook --------- */

export function useTerminal(): TerminalContextValue {
  const ctx = useContext(TerminalContext);
  if (!ctx) {
    throw new Error("useTerminal must be used inside TerminalProvider");
  }
  return ctx;
}
