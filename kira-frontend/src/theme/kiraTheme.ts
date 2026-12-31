// src/theme/kiraTheme.ts
import { createTheme } from "@mui/material/styles";

export const kiraTheme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#0e0f12",
      paper: "rgba(20,20,25,0.85)",
    },
    primary: { main: "#C9A24D" },
    secondary: { main: "#f5deb3" },
    text: {
      primary: "#F4F6F8",
      secondary: "rgba(244,246,248,0.72)",
    },
    divider: "rgba(244,246,248,0.12)",
  },

  shape: { borderRadius: 16 },

  typography: {
    fontFamily: [
      "Inter",
      "system-ui",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "Roboto",
      "Arial",
      "sans-serif",
    ].join(","),
    h4: { fontWeight: 900, letterSpacing: 0.2 },
    h5: { fontWeight: 800 },
    h6: { fontWeight: 800 },
    button: { textTransform: "none", fontWeight: 800 },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "#0e0f12",
        },
        a: {
          color: "inherit",
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 2,
          border: "1px solid rgba(255,255,255,.08)",
          background: "rgba(20,20,25,0.65)",
          backdropFilter: "blur(10px)",
        },
      },
    },

    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
        },
      },
    },
  },
});
