"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { TerminalAgentId } from "@/lib/types";
import type {
  PageContextInput,
  SendCommandOptions,
  TerminalContextValue,
} from "./terminalDockTypes";
import { useLiveEvents } from "./useLiveEvents";

export type { PageContextInput, SendCommandOptions, TerminalContextValue };

/* --------- Constants & Helpers --------- */

const DEFAULT_WIDTH = 420;
const MIN_WIDTH = 300;
const MAX_WIDTH = 760;
const STORAGE_OPEN_KEY = "cvray.dock.open";
const STORAGE_WIDTH_KEY = "cvray.dock.width";

interface LiveSyncValue {
  dataVersion: number;
  liveConnected: boolean;
}

const TerminalContext = createContext<TerminalContextValue | null>(null);
const LiveSyncContext = createContext<LiveSyncValue>({ dataVersion: 0, liveConnected: false });

function clampDockWidth(next: number): number {
  const viewportCap =
    typeof window !== "undefined" ? Math.max(MIN_WIDTH, window.innerWidth - 320) : MAX_WIDTH;
  const maxAllowed = Math.min(MAX_WIDTH, viewportCap);
  return Math.max(MIN_WIDTH, Math.min(maxAllowed, Math.round(next)));
}

function sanitizeTerminalCommand(raw: string): string {
  // Strip control characters and CR/LF to prevent injected extra commands into the PTY.
  return raw.replace(/[\r\n\x00-\x1f\x7f]+/g, " ").trim();
}

/* --------- Provider Component --------- */

export function TerminalProvider({ children }: { children: React.ReactNode }) {
  const [activeAgent, setActiveAgentState] = useState<TerminalAgentId>("claude");
  const [open, setOpenState] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [width, setWidthState] = useState(DEFAULT_WIDTH);
  const [pageContext, setPageContext] = useState<PageContextInput | null>(null);
  const { dataVersion, liveConnected } = useLiveEvents();

  const activeAgentRef = useRef<TerminalAgentId>(activeAgent);
  activeAgentRef.current = activeAgent;

  const sendersRef = useRef<Map<TerminalAgentId, (data: string) => void>>(new Map());
  const pendingRef = useRef<Map<TerminalAgentId, string[]>>(new Map());
  const lastCtxKeyRef = useRef<string>("");
  const ctxAbortRef = useRef<AbortController | null>(null);

  /* --------- Hydrate Dock Preferences & Global AI Setting --------- */
  useEffect(() => {
    try {
      const savedOpen = window.localStorage.getItem(STORAGE_OPEN_KEY);
      if (savedOpen === "0") setOpenState(false);
      else if (savedOpen === "1") setOpenState(true);
      const savedWidth = Number(window.localStorage.getItem(STORAGE_WIDTH_KEY));
      if (Number.isFinite(savedWidth) && savedWidth >= MIN_WIDTH) {
        setWidthState(clampDockWidth(savedWidth));
      }
    } catch {
      // Ignore storage access failures in private browsing
    }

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

  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    try {
      window.localStorage.setItem(STORAGE_OPEN_KEY, next ? "1" : "0");
    } catch {
      // Best-effort persistence
    }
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
    const clamped = clampDockWidth(next);
    setWidthState(clamped);
    try {
      window.localStorage.setItem(STORAGE_WIDTH_KEY, String(clamped));
    } catch {
      // Best-effort persistence
    }
  }, []);

  const toggleOpen = useCallback(() => {
    setOpenState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_OPEN_KEY, next ? "1" : "0");
      } catch {
        // Best-effort persistence
      }
      return next;
    });
  }, []);

  /* --------- Keyboard Shortcut (Cmd/Ctrl + J) --------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "j") return;
      // Preserve Ctrl+J (Unix LF) when typing inside xterm; Cmd+J still toggles on macOS.
      const inTerminal = Boolean(document.activeElement?.closest(".xterm"));
      if (inTerminal && e.ctrlKey && !e.metaKey) return;
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        toggleOpen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleOpen]);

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
      const cleaned = sanitizeTerminalCommand(text);
      if (!cleaned) return;
      const target = options?.agent ?? activeAgentRef.current;
      // Never auto-submit natural-language prompts containing shell metacharacters into raw shell.
      const isRiskyShellPrompt =
        target === "shell" &&
        options?.agent !== "shell" &&
        (/[`$();|&<>]/.test(cleaned) || !cleaned.startsWith("cvray "));
      const submit = isRiskyShellPrompt ? false : (options?.submit ?? true);
      const payload = submit ? `${cleaned}\r` : cleaned;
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
    [setActiveAgent, setOpen],
  );

  /* --------- Page Context Sync --------- */
  const updatePageContext = useCallback((ctx: PageContextInput) => {
    const key = JSON.stringify(ctx);
    if (key === lastCtxKeyRef.current) return;
    lastCtxKeyRef.current = key;
    setPageContext(ctx);

    ctxAbortRef.current?.abort();
    const controller = new AbortController();
    ctxAbortRef.current = controller;

    void fetch("/api/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: key,
      signal: controller.signal,
    }).catch(() => {
      if (!controller.signal.aborted && lastCtxKeyRef.current === key) {
        lastCtxKeyRef.current = "";
      }
    });
  }, []);

  const liveSyncValue = useMemo(
    () => ({ dataVersion, liveConnected }),
    [dataVersion, liveConnected],
  );

  const contextValue = useMemo<TerminalContextValue>(
    () => ({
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
    }),
    [
      activeAgent,
      setActiveAgent,
      open,
      setOpen,
      toggleOpen,
      settingsOpen,
      width,
      setWidth,
      sendCommand,
      registerSender,
      pageContext,
      updatePageContext,
      dataVersion,
      liveConnected,
    ],
  );

  return (
    <LiveSyncContext.Provider value={liveSyncValue}>
      <TerminalContext.Provider value={contextValue}>{children}</TerminalContext.Provider>
    </LiveSyncContext.Provider>
  );
}

/* --------- Hooks --------- */

export function useLiveSync(): LiveSyncValue {
  return useContext(LiveSyncContext);
}

export function useTerminal(): TerminalContextValue {
  const ctx = useContext(TerminalContext);
  if (!ctx) {
    throw new Error("useTerminal must be used inside TerminalProvider");
  }
  return ctx;
}
