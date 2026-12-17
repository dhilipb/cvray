"use client";

import React, { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import type { TerminalAgentId } from "@/lib/types";
import { useTerminal } from "./TerminalContext";
import {
  DOCK_COLORS,
  type ServerTerminalMessage,
  type TerminalSessionStatus,
} from "./terminalDockTypes";
import { decodeBase64Bytes, XTERM_THEME } from "./xtermConfig";

/* --------- Types --------- */

export interface XtermInstanceProps {
  agent: TerminalAgentId;
  active: boolean;
  visible: boolean;
  restartNonce: number;
  onStatusChange: (status: TerminalSessionStatus) => void;
}

/* --------- Component --------- */

export function XtermInstance({
  agent,
  active,
  visible,
  restartNonce,
  onStatusChange,
}: XtermInstanceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const statusCallbackRef = useRef(onStatusChange);
  const { registerSender } = useTerminal();

  useEffect(() => {
    statusCallbackRef.current = onStatusChange;
  }, [onStatusChange]);

  /* --------- Mount Xterm + WebSocket Session --------- */

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    statusCallbackRef.current("connecting");

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, Monaco, Consolas, monospace",
      fontSize: 12,
      lineHeight: 1,
      scrollback: 5000,
      theme: XTERM_THEME,
    });
    const fitAddon = new FitAddon();
    const linksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(linksAddon);
    term.open(container);
    fitAddon.fit();

    termRef.current = term;
    fitRef.current = fitAddon;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const initialCols = Math.max(20, term.cols || 100);
    const initialRows = Math.max(8, term.rows || 30);
    const wsUrl = `${protocol}//${window.location.host}/ws/terminal?agent=${encodeURIComponent(agent)}&cols=${initialCols}&rows=${initialRows}${restartNonce > 0 ? "&restart=1" : ""}`;
    const ws = new WebSocket(wsUrl);

    let ready = false;
    const outbox: string[] = [];

    const sendInput = (data: string) => {
      if (ws.readyState === WebSocket.OPEN && ready) {
        ws.send(JSON.stringify({ type: "input", data }));
        return;
      }
      if (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN) {
        outbox.push(data);
      }
    };

    const sendResize = (cols: number, rows: number) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "resize", cols, rows }));
      }
    };

    const unregister = registerSender(agent, sendInput);

    /* --------- Mac Shortcuts: Cmd+Backspace / Cmd+Arrows / Opt+Backspace --------- */

    term.attachCustomKeyEventHandler((e) => {
      if (e.type !== "keydown") return true;
      const seq = e.metaKey
        ? { Backspace: "\x15", ArrowLeft: "\x01", ArrowRight: "\x05" }[e.key]
        : e.altKey && e.key === "Backspace"
          ? "\x17"
          : undefined;
      if (seq === undefined) return true;
      sendInput(seq);
      return false;
    });

    /* --------- Image Paste: save file, type its path --------- */

    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (!item.type.startsWith("image/")) continue;
        const file = item.getAsFile();
        if (!file) continue;
        e.preventDefault();
        e.stopPropagation();
        void fetch("/api/terminal/paste-image", {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        })
          .then((res) => (res.ok ? (res.json() as Promise<{ path: string }>) : null))
          .then((json) => {
            if (json) sendInput(`${json.path} `);
          });
        return;
      }
    };
    container.addEventListener("paste", onPaste, true);
    const dataDisposable = term.onData((data) => sendInput(data));
    const resizeDisposable = term.onResize(({ cols, rows }) => sendResize(cols, rows));

    ws.onopen = () => statusCallbackRef.current("connected");

    ws.onmessage = (event) => {
      let msg: ServerTerminalMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerTerminalMessage;
      } catch {
        return;
      }
      if (msg.type === "ready") {
        ready = true;
        statusCallbackRef.current("connected");
        for (let i = 0; i < outbox.length; i += 1) {
          ws.send(JSON.stringify({ type: "input", data: outbox[i] }));
        }
        outbox.length = 0;
        sendResize(term.cols, term.rows);
      } else if (msg.type === "output") {
        term.write(msg.encoding === "base64" ? decodeBase64Bytes(msg.data) : msg.data);
      } else if (msg.type === "exit") {
        statusCallbackRef.current("exited");
        term.write(`\r\n\x1b[38;2;156;163;175m[session exited with code ${msg.code}]\x1b[0m\r\n`);
      }
    };

    ws.onclose = () => {
      statusCallbackRef.current("exited");
      if (!ready) {
        term.write(
          "\r\n\x1b[38;2;245;158;11m[AI terminal offline]\x1b[0m Could not connect to \x1b[1m/ws/terminal\x1b[0m.\r\n" +
            "\x1b[38;2;156;163;175mRestart the app with `pnpm dev` (runs node server.mjs) and click Restart.\x1b[0m\r\n",
        );
      }
    };
    ws.onerror = () => statusCallbackRef.current("exited");

    let rafId = 0;
    const observer = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        if (container.clientWidth > 0 && container.clientHeight > 0) {
          fitAddon.fit();
        }
      });
    });
    observer.observe(container);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener("paste", onPaste, true);
      unregister();
      dataDisposable.dispose();
      resizeDisposable.dispose();
      ws.close();
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [agent, restartNonce, registerSender]);

  /* --------- Refit & Focus on Activation --------- */

  useEffect(() => {
    if (!active || !visible) return;
    const frame = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (container && container.clientWidth > 0 && container.clientHeight > 0) {
        fitRef.current?.fit();
      }
      termRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, visible]);

  return (
    <Box
      ref={containerRef}
      sx={{
        width: "100%",
        height: "100%",
        bgcolor: DOCK_COLORS.terminal,
        overflow: "hidden",
        px: 1,
        py: 0.75,
        boxSizing: "border-box",
        "& .xterm": { height: "100%" },
        "& .xterm-viewport": { bgcolor: `${DOCK_COLORS.terminal} !important` },
      }}
    />
  );
}
