import { createTheme } from "@mui/material/styles";

/* --------- Design Tokens --------- */

export const TOKENS = {
  canvas: "#060508",
  surface1: "#0B0A0F",
  surface2: "#121018",
  border: "#221D2E",
  borderHover: "#3D3352",
  inkPrimary: "#E6E3EE",
  inkSecondary: "#A19BB0",
  inkMuted: "#7A7489",
  accent: "#B98CFF",
  accentHover: "#CBA8FF",
  accentInk: "#0B0612",
  accentSoft: "rgba(185, 140, 255, 0.14)",
  accentFaint: "rgba(185, 140, 255, 0.06)",
} as const;

// CSS variables come from the geist package fonts applied on <html> in src/app/layout.tsx.
export const SANS =
  'var(--font-geist-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const MONO = "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace";

const FOCUS_RING = { outline: `1px solid ${TOKENS.accent}`, outlineOffset: 1 } as const;
const FLAT_SURFACE = {
  backgroundImage: "none",
  backgroundColor: TOKENS.surface1,
  border: `1px solid ${TOKENS.border}`,
  boxShadow: "none",
  borderRadius: 3,
} as const;
const POPUP = {
  ...FLAT_SURFACE,
  borderColor: TOKENS.borderHover,
  backgroundColor: TOKENS.surface2,
};

/* --------- Theme Definition --------- */

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: TOKENS.accent, dark: TOKENS.accentHover, contrastText: TOKENS.accentInk },
    secondary: { main: "#5AA9FF", contrastText: TOKENS.canvas },
    background: { default: TOKENS.canvas, paper: TOKENS.surface1 },
    text: {
      primary: TOKENS.inkPrimary,
      secondary: TOKENS.inkSecondary,
      disabled: TOKENS.inkMuted,
    },
    divider: TOKENS.border,
    success: { main: "#3DDC8C" },
    info: { main: "#5AA9FF" },
    warning: { main: "#FFB020" },
    error: { main: "#FF5F5F" },
  },
  typography: {
    fontFamily: SANS,
    fontSize: 13,
    h1: { fontWeight: 700, letterSpacing: "-0.02em" },
    h2: { fontWeight: 700, letterSpacing: "-0.02em" },
    h3: { fontWeight: 700, letterSpacing: "-0.01em" },
    h4: { fontWeight: 700, fontSize: "1.25rem" },
    h5: { fontWeight: 700, fontSize: "1.1rem" },
    h6: { fontWeight: 700, fontSize: "0.95rem" },
    subtitle1: { fontWeight: 600, fontSize: "0.85rem" },
    subtitle2: { fontWeight: 600, fontSize: "0.8rem" },
    body1: { fontSize: "0.82rem" },
    body2: { fontSize: "0.78rem", lineHeight: 1.55 },
    caption: { fontSize: "0.7rem" },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0, fontSize: "0.75rem" },
    overline: {
      fontFamily: MONO,
      fontWeight: 600,
      letterSpacing: "0.08em",
      fontSize: "0.66rem",
      lineHeight: 1.6,
    },
  },
  shape: { borderRadius: 3 },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { fontFeatureSettings: '"calt" 1, "zero" 1' } },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiPaper: { styleOverrides: { root: FLAT_SURFACE } },
    MuiCard: { styleOverrides: { root: FLAT_SURFACE } },
    MuiAppBar: {
      styleOverrides: {
        root: { backgroundImage: "none", boxShadow: "none", borderRadius: 0, border: "none" },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, size: "small" },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: {
            backgroundColor: "#7E55CC",
            color: "#FFFFFF",
            "&:hover": { backgroundColor: "#8C63D9" },
          },
        },
      ],
      styleOverrides: {
        root: { borderRadius: 3, boxShadow: "none", "&:focus-visible": FOCUS_RING },
        sizeSmall: { padding: "3px 10px", minHeight: 26 },
        startIcon: { marginRight: 6, "& > *:nth-of-type(1)": { fontSize: 15 } },
        outlined: {
          borderColor: TOKENS.border,
          color: TOKENS.inkPrimary,
          "&:hover": { borderColor: TOKENS.accent, backgroundColor: TOKENS.accentFaint },
        },
        text: { "&:hover": { backgroundColor: TOKENS.accentFaint } },
      },
    },
    MuiIconButton: {
      defaultProps: { size: "small" },
      styleOverrides: {
        root: {
          borderRadius: 3,
          "&:hover": { color: TOKENS.accent, backgroundColor: TOKENS.accentFaint },
          "&:focus-visible": FOCUS_RING,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: TOKENS.canvas,
          borderRadius: 3,
          caretColor: TOKENS.accent,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: TOKENS.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: TOKENS.borderHover },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: TOKENS.accent,
            borderWidth: 1,
          },
        },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { "&.Mui-focused": { color: TOKENS.accent } } } },
    MuiDialog: { styleOverrides: { paper: POPUP } },
    MuiBackdrop: { styleOverrides: { root: { backgroundColor: "rgba(0, 0, 0, 0.7)" } } },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontSize: "0.85rem",
          fontWeight: 700,
          padding: "10px 16px",
          borderBottom: `1px solid ${TOKENS.border}`,
          marginBottom: 12,
        },
      },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: "8px 16px" } } },
    MuiDialogActions: {
      styleOverrides: { root: { padding: "8px 16px", borderTop: `1px solid ${TOKENS.border}` } },
    },
    MuiMenu: { styleOverrides: { paper: POPUP, list: { padding: 2 } } },
    MuiPopover: { styleOverrides: { paper: POPUP } },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: "0.78rem",
          minHeight: 28,
          borderRadius: 2,
          "&:hover": { backgroundColor: TOKENS.accentSoft },
          "&.Mui-selected": { backgroundColor: TOKENS.accentSoft },
        },
      },
    },
    MuiTooltip: {
      defaultProps: { enterDelay: 300, disableInteractive: true },
      styleOverrides: {
        tooltip: {
          backgroundColor: TOKENS.canvas,
          border: `1px solid ${TOKENS.borderHover}`,
          color: TOKENS.inkPrimary,
          fontFamily: MONO,
          fontSize: "0.68rem",
          borderRadius: 2,
        },
      },
    },
    MuiChip: {
      defaultProps: { size: "small" },
      styleOverrides: {
        root: {
          borderRadius: 2,
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: "0.68rem",
          height: 20,
        },
        outlined: { borderColor: TOKENS.border },
      },
    },
    MuiTabs: {
      styleOverrides: { root: { minHeight: 32 }, indicator: { height: 2 } },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 500,
          fontSize: "0.75rem",
          minHeight: 32,
          padding: "4px 12px",
          color: TOKENS.inkSecondary,
          "&.Mui-selected": { color: TOKENS.inkPrimary, fontWeight: 700 },
          "&:focus-visible": { ...FOCUS_RING, outlineOffset: -1 },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 500,
          fontSize: "0.72rem",
          padding: "2px 10px",
          borderColor: TOKENS.border,
          color: TOKENS.inkSecondary,
          "&.Mui-selected": {
            color: TOKENS.accent,
            backgroundColor: TOKENS.accentSoft,
            "&:hover": { backgroundColor: TOKENS.accentSoft },
          },
        },
      },
    },
    MuiSkeleton: { styleOverrides: { root: { backgroundColor: TOKENS.surface2 } } },
    MuiDivider: { styleOverrides: { root: { borderColor: TOKENS.border } } },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 3, boxShadow: "none", border: `1px solid ${TOKENS.border}` },
      },
    },
  },
});
