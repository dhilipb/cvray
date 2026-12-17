import type { ActiveContext, TerminalAgentId, TerminalAgentInfo } from "@/lib/types";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

export type PageContextInput = Omit<ActiveContext, "updatedAt">;

export interface SendCommandOptions {
  agent?: TerminalAgentId;
  submit?: boolean;
}

export interface TerminalContextValue {
  activeAgent: TerminalAgentId;
  setActiveAgent: (agent: TerminalAgentId) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  width: number;
  setWidth: (width: number) => void;
  sendCommand: (text: string, options?: SendCommandOptions) => void;
  registerSender: (agent: TerminalAgentId, sender: (data: string) => void) => () => void;
  pageContext: PageContextInput | null;
  updatePageContext: (ctx: PageContextInput) => void;
  dataVersion: number;
  liveConnected: boolean;
}

export type TerminalSessionStatus = "connecting" | "connected" | "exited";

export interface QuickActionItem {
  id: string;
  label: string;
  command: string;
  emphasis?: boolean;
}

export type ServerTerminalMessage =
  | { type: "ready"; agent: TerminalAgentId; command: string; cwd: string }
  | { type: "output"; data: string; encoding?: "utf8" | "base64" }
  | { type: "exit"; code: number };

/* --------- Flat Dark Palette --------- */

export const DOCK_COLORS = {
  canvas: TOKENS.canvas,
  panel: TOKENS.surface1,
  elevated: TOKENS.surface2,
  terminal: "#040306",
  border: TOKENS.border,
  hoverBorder: TOKENS.borderHover,
  text: TOKENS.inkPrimary,
  muted: TOKENS.inkSecondary,
  dimmed: TOKENS.inkMuted,
  accent: TOKENS.accent,
  shell: "#10B981",
  claude: "#D97706",
  gemini: "#3B82F6",
  agy: "#A855F7",
} as const;

/* --------- Default Agents --------- */

export const DEFAULT_TERMINAL_AGENTS: TerminalAgentInfo[] = [
  {
    id: "claude",
    label: "Claude",
    command: "claude",
    available: true,
    path: null,
    accent: DOCK_COLORS.claude,
  },
  {
    id: "gemini",
    label: "Gemini",
    command: "gemini",
    available: true,
    path: null,
    accent: DOCK_COLORS.gemini,
  },
  {
    id: "agy",
    label: "Agy",
    command: "agy",
    available: true,
    path: null,
    accent: DOCK_COLORS.agy,
  },
  {
    id: "shell",
    label: "Shell",
    command: "zsh",
    available: true,
    path: null,
    accent: DOCK_COLORS.shell,
  },
];

/* --------- Context & Quick Action Builders --------- */

export function buildContextPrompt(
  activeAgent: TerminalAgentId,
  pageContext: PageContextInput | null,
): string {
  if (activeAgent === "shell") {
    return "cvray context";
  }
  if (!pageContext) {
    return "Run `cvray context` to see my current page and active profile or job.";
  }
  const parts: string[] = [`route=${pageContext.route}`];
  if (pageContext.profileId) {
    const name = pageContext.profileName ? ` (${pageContext.profileName})` : "";
    parts.push(`profile=${pageContext.profileId}${name}`);
  }
  if (pageContext.jobId) {
    const label = [pageContext.jobRole, pageContext.jobCompany].filter(Boolean).join(" @ ");
    parts.push(`job=${pageContext.jobId}${label ? ` (${label})` : ""}`);
  }
  return `Context: ${parts.join(", ")}. Run \`cvray context\` if you need full details.`;
}

export function buildQuickActions(
  activeAgent: TerminalAgentId,
  pageContext: PageContextInput | null,
): QuickActionItem[] {
  const isShell = activeAgent === "shell";
  const actions: QuickActionItem[] = [
    {
      id: "status",
      label: "status",
      command: isShell ? "cvray status" : "Run `cvray status` and summarize the workspace.",
    },
    {
      id: "context",
      label: "context",
      command: isShell
        ? "cvray context"
        : "Run `cvray context` to inspect what I am currently viewing.",
    },
  ];

  if (pageContext?.jobId) {
    const jobId = pageContext.jobId;
    actions.push({
      id: "tailor-cv",
      label: "Tailor CV",
      emphasis: true,
      command: isShell
        ? `cvray job get ${jobId}`
        : `Inspect my active job via \`cvray context\`, check ATS fit with \`cvray cv ats --job ${jobId}\`, and tailor the CV to match the job description.`,
    });
    actions.push({
      id: "ats-check",
      label: "ATS Check",
      command: isShell
        ? `cvray cv ats --job ${jobId}`
        : `Run \`cvray cv ats --job ${jobId}\` and give me concise keyword and impact improvements.`,
    });
  } else if (pageContext?.profileId) {
    const profileId = pageContext.profileId;
    actions.push({
      id: "review-cv",
      label: "Review CV",
      emphasis: true,
      command: isShell
        ? `cvray profile get ${profileId}`
        : `Inspect my active profile via \`cvray context\` and \`cvray profile get ${profileId}\`, then review my CV for clarity, metrics, and structure.`,
    });
  }

  return actions;
}
