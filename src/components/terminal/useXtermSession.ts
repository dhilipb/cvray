"use client";

import { useEffect, useRef } from "react";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { WebglAddon } from "@xterm/addon-webgl";
import { Terminal } from "@xterm/xterm";
import type { TerminalAgentId } from "@/lib/types";
import { useTerminal } from "./TerminalContext";
import type { ServerTerminalMessage, TerminalSessionStatus } from "./terminalDockTypes";
import { XTERM_THEME } from "./xtermConfig";
import { attachTerminalInput } from "./xtermInput";

/* --------- Constants --------- */

const WS_CLOSE_REPLACED = 4000;

interface UseXtermSessionArgs {
  containerRef: React.RefObject<HTMLDivElement | null>;
  agent: TerminalAgentId;
  active: boolean;
  visible: boolean;
  restartNonce: number;
  onStatusChange: (agent: TerminalAgentId, status: TerminalSessionStatus) => void;
}

/* --------- Hook: Xterm + WebSocket Lifecycle --------- */

export function useXtermSession({
  containerRef,
  agent,
  active,
  visible,
  restartNonce,
  onStatusChange,
}: UseXtermSessionArgs): void {
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const webglRef = useRef<WebglAddon | null>(null);
  const statusCbRef = useRef(onStatusChange);
  statusCbRef.current = onStatusChange;

  const { registerSender } = useTerminal();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    statusCbRef.current(agent, "connecting");

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, Monaco, Consolas, monospace",
      fontSize: 12,
      lineHeight: 1,
      scrollback: 5000,
      theme: XTERM_THEME,
    });
    const fitAddon = new FitAddon();
    const linksAddon = new WebLinksAddon((_ev, uri) => {
      if (/^https?:\/\//i.test(uri)) {
        window.open(uri, "_blank", "noopener,noreferrer");
      }
    });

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
    let exited = false;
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
    const detachInput = attachTerminalInput(term, container, sendInput);
    const dataDisposable = term.onData((data) => sendInput(data));
    const resizeDisposable = term.onResize(({ cols, rows }) => sendResize(cols, rows));

    ws.onopen = () => statusCbRef.current(agent, "connected");

    ws.onmessage = (event) => {
      let msg: ServerTerminalMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerTerminalMessage;
      } catch {
        return;
      }
      if (msg.type === "ready") {
        ready = true;
        statusCbRef.current(agent, "connected");
        for (let i = 0; i < outbox.length; i += 1) {
          ws.send(JSON.stringify({ type: "input", data: outbox[i] }));
        }
        outbox.length = 0;
        sendResize(term.cols, term.rows);
      } else if (msg.type === "output") {
        term.write(msg.data);
      } else if (msg.type === "exit") {
        exited = true;
        statusCbRef.current(agent, "exited");
        term.write(`\r\n\x1b[38;2;156;163;175m[session exited with code ${msg.code}]\x1b[0m\r\n`);
      }
    };

    ws.onclose = (ev) => {
      statusCbRef.current(agent, "exited");
      if (ev.code === WS_CLOSE_REPLACED) {
        term.write(
          "\r\n\x1b[38;2;245;158;11m[session moved]\x1b[0m Attached in another browser tab. Click Restart to reclaim here.\r\n",
        );
      } else if (!ready) {
        term.write(
          "\r\n\x1b[38;2;245;158;11m[AI terminal offline]\x1b[0m Could not connect to \x1b[1m/ws/terminal\x1b[0m.\r\n" +
            "\x1b[38;2;156;163;175mEnsure CVRay server is running (`node server.mjs`) and click Restart.\x1b[0m\r\n",
        );
      } else if (!exited) {
        term.write(
          "\r\n\x1b[38;2;245;158;11m[disconnected]\x1b[0m Terminal connection lost. Click Restart to reconnect.\r\n",
        );
      }
    };
    ws.onerror = () => statusCbRef.current(agent, "exited");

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
      detachInput();
      unregister();
      dataDisposable.dispose();
      resizeDisposable.dispose();
      // Detach socket handlers before closing so stale onclose doesn't clobber a restarted session.
      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;
      ws.close();
      webglRef.current?.dispose();
      webglRef.current = null;
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [agent, restartNonce, registerSender, containerRef]);

  /* --------- WebGL Lifecycle, Refit & Focus on Active/Visible --------- */

  useEffect(() => {
    const term = termRef.current;
    if (!term) return;

    if (!active || !visible) {
      // Free WebGL context on hidden tabs so multiple agents never hit browser context limits.
      if (webglRef.current) {
        webglRef.current.dispose();
        webglRef.current = null;
      }
      return;
    }

    if (!webglRef.current) {
      try {
        const webgl = new WebglAddon();
        webgl.onContextLoss(() => {
          webgl.dispose();
          if (webglRef.current === webgl) webglRef.current = null;
          fitRef.current?.fit();
          term.refresh(0, Math.max(0, term.rows - 1));
        });
        term.loadAddon(webgl);
        webglRef.current = webgl;
      } catch {
        // DOM renderer fallback
      }
    }

    const frame = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (container && container.clientWidth > 0 && container.clientHeight > 0) {
        fitRef.current?.fit();
      }
      term.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, visible, containerRef]);
}
