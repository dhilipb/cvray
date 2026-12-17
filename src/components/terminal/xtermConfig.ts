import type { ITheme } from "@xterm/xterm";
import type { TerminalAgentId, TerminalAgentInfo } from "@/lib/types";
import { DOCK_COLORS, type TerminalSessionStatus } from "./terminalDockTypes";

export const INITIAL_RESTART_NONCES: Record<TerminalAgentId, number> = {
  claude: 0,
  gemini: 0,
  agy: 0,
  shell: 0,
};

export const INITIAL_AGENT_STATUSES: Record<TerminalAgentId, TerminalSessionStatus> = {
  claude: "connecting",
  gemini: "connecting",
  agy: "connecting",
  shell: "connecting",
};

/* --------- Xterm Flat Dark Theme --------- */

export const XTERM_THEME: ITheme = {
  background: DOCK_COLORS.terminal,
  foreground: "#E5E7EB",
  cursor: DOCK_COLORS.emerald,
  cursorAccent: DOCK_COLORS.terminal,
  selectionBackground: "#243B34",
  black: "#111318",
  red: "#EF4444",
  green: "#10B981",
  yellow: "#F59E0B",
  blue: "#3B82F6",
  magenta: "#A855F7",
  cyan: "#06B6D4",
  white: "#E5E7EB",
  brightBlack: "#4B5563",
  brightRed: "#F87171",
  brightGreen: "#34D399",
  brightYellow: "#FBBF24",
  brightBlue: "#60A5FA",
  brightMagenta: "#C084FC",
  brightCyan: "#22D3EE",
  brightWhite: "#F9FAFB",
};

/* --------- Encoding & Agent Discovery Helpers --------- */

// Raw bytes: xterm's own UTF-8 decoder is stateful, so multibyte chars split across chunks survive.
export function decodeBase64Bytes(encoded: string): Uint8Array {
  const binary = window.atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function parseAgentsResponse(payload: unknown): TerminalAgentInfo[] | null {
  if (Array.isArray(payload)) {
    return payload as TerminalAgentInfo[];
  }
  if (typeof payload === "object" && payload !== null && "agents" in payload) {
    const wrapped = (payload as { agents: unknown }).agents;
    if (Array.isArray(wrapped)) {
      return wrapped as TerminalAgentInfo[];
    }
  }
  return null;
}
