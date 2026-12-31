import { createTheme } from "@mui/material/styles";

export const kiraTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#171717",
      light: "#404040",
      dark: "#090909",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#171717",
    },
    background: {
      default: "#F7F7F7",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#171717",
      secondary: "#666666",
    },
    divider: "#E4E4E4",
  },

  typography: {
    fontFamily: [
      "Inter Variable",
      "system-ui",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "Roboto",
      "Arial",
      "sans-serif",
    ].join(","),
    h4: { fontWeight: 800, letterSpacing: -0.5 },
    h5: { fontWeight: 750 },
    button: { textTransform: "none", fontWeight: 700 },
  },

  shape: { borderRadius: 12 },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "#F7F7F7",
          backgroundImage: "none",
        },
      },
    },

    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "rgba(255,255,255,0.94)",
          color: "#171717",
          backdropFilter: "blur(14px)",
          borderBottom: "1px solid #E4E4E4",
          boxShadow: "none",
        },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "#FFFFFF",
          border: "1px solid #E4E4E4",
          boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
          transition:
            "transform .2s ease, box-shadow .2s ease, border-color .2s ease",
          "&:hover": {
            boxShadow: "0 14px 40px rgba(0,0,0,0.10)",
          },
        },
      },
    },

    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },

    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 10 },
        containedPrimary: {
          boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
        },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "#FFFFFF",
          borderRadius: 10,
        },
        notchedOutline: {
          borderColor: "#D9DEE6",
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          backgroundColor: "#F4F5F7",
          borderColor: "#E4E4E4",
        },
      },
    },
  },
});
