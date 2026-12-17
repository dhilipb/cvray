import { createTheme } from "@mui/material/styles";

/* --------- Design Tokens --------- */

export const TOKENS = {
  canvas: "#0C0D10",
  surface1: "#13151A",
  surface2: "#1A1D24",
  border: "#242832",
  borderHover: "#323846",
  inkPrimary: "#F3F4F6",
  inkSecondary: "#9CA3AF",
  inkMuted: "#6B7280",
  accent: "#10B981",
  accentHover: "#059669",
  accentInk: "#06281E",
} as const;

/* --------- Theme Definition --------- */

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: TOKENS.accent,
      dark: TOKENS.accentHover,
      contrastText: TOKENS.accentInk,
    },
    secondary: {
      main: "#3B82F6",
      contrastText: TOKENS.canvas,
    },
    background: {
      default: TOKENS.canvas,
      paper: TOKENS.surface1,
    },
    text: {
      primary: TOKENS.inkPrimary,
      secondary: TOKENS.inkSecondary,
      disabled: TOKENS.inkMuted,
    },
    divider: TOKENS.border,
    success: { main: "#10B981" },
    info: { main: "#3B82F6" },
    warning: { main: "#F59E0B" },
    error: { main: "#EF4444" },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 700, letterSpacing: "-0.02em" },
    h2: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 700, letterSpacing: "-0.02em" },
    h3: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 700, letterSpacing: "-0.015em" },
    h4: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 700, letterSpacing: "-0.015em" },
    h5: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 700, letterSpacing: "-0.01em" },
    h6: { fontFamily: '"Outfit", "Inter", sans-serif', fontWeight: 600, letterSpacing: "-0.01em" },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: {
    borderRadius: 6,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: TOKENS.surface1,
          border: `1px solid ${TOKENS.border}`,
          boxShadow: "none",
          borderRadius: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: TOKENS.surface1,
          border: `1px solid ${TOKENS.border}`,
          boxShadow: "none",
          borderRadius: 8,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: TOKENS.surface1,
          border: "none",
          boxShadow: "none",
          borderRadius: 0,
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: {
            backgroundColor: TOKENS.accent,
            color: TOKENS.accentInk,
            "&:hover": { backgroundColor: TOKENS.accentHover },
          },
        },
      ],
      styleOverrides: {
        root: {
          borderRadius: 6,
          boxShadow: "none",
          "&:hover": { boxShadow: "none" },
          "&:focus-visible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: 2 },
        },
        outlined: {
          borderColor: TOKENS.border,
          "&:hover": { borderColor: TOKENS.borderHover, backgroundColor: TOKENS.surface2 },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          "&:focus-visible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: 2 },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: TOKENS.surface2,
          borderRadius: 6,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: TOKENS.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: TOKENS.borderHover },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: TOKENS.accent,
            borderWidth: 1,
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: TOKENS.surface1,
          backgroundImage: "none",
          border: `1px solid ${TOKENS.border}`,
          borderRadius: 8,
          boxShadow: "none",
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: TOKENS.surface1,
          backgroundImage: "none",
          border: `1px solid ${TOKENS.border}`,
          borderRadius: 8,
          boxShadow: "none",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 600 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          "&:focus-visible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: -2 },
        },
      },
    },
    MuiSkeleton: {
      styleOverrides: {
        root: { backgroundColor: TOKENS.surface2 },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: TOKENS.border },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 6, boxShadow: "none", border: `1px solid ${TOKENS.border}` },
      },
    },
  },
});
