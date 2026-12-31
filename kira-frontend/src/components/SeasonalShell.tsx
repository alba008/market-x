// src/components/SeasonalShell.tsx
import React from "react";
import { Box} from "@mui/material";
import AdBanner from "../components/AdBanner";


const HOLIDAY_MODE =
  String((import.meta as any).env?.VITE_HOLIDAY_MODE ?? "true").toLowerCase() === "true";

/**
 * ❄️ Modern Winter Overlay Pack:
 * - Aurora glow background (fixed, behind all)
 * - Subtle snow layers (fixed, above bg but below content)
 * - Frost vignette (edges) for “cold glass” feel
 * - Clean seasonal ribbon (sticky, optional)
 */

function AuroraBackground() {
  return (
    <Box
      aria-hidden
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        background:
          "radial-gradient(1200px 700px at 10% 0%, rgba(100,210,255,0.14), transparent 60%)," +
          "radial-gradient(900px 600px at 85% 10%, rgba(201,162,77,0.10), transparent 55%)," +
          "radial-gradient(900px 700px at 40% 120%, rgba(170,120,255,0.08), transparent 60%)," +
          "linear-gradient(180deg, rgba(10,12,16,0.92), rgba(10,12,16,0.94))",
      }}
    />
  );
}

function FrostVignette() {
  return (
    <Box
      aria-hidden
      sx={{
        pointerEvents: "none",
        position: "fixed",
        inset: 0,
        zIndex: 2,
        opacity: 0.55,
        background:
          "radial-gradient(closest-side at 10% 10%, rgba(244,246,248,0.08), transparent 65%)," +
          "radial-gradient(closest-side at 90% 12%, rgba(244,246,248,0.06), transparent 70%)," +
          "radial-gradient(closest-side at 50% 100%, rgba(244,246,248,0.04), transparent 70%)," +
          "linear-gradient(180deg, rgba(0,0,0,0.0), rgba(0,0,0,0.25))",
        mixBlendMode: "screen",
      }}
    />
  );
}

function SnowOverlay() {
  return (
    <Box
      aria-hidden
      sx={{
        pointerEvents: "none",
        position: "fixed",
        inset: 0,
        zIndex: 3,
        opacity: 0.22,
        backgroundImage: `
          radial-gradient(circle, rgba(255,255,255,0.85) 1.15px, transparent 2.25px),
          radial-gradient(circle, rgba(255,255,255,0.55) 1.0px, transparent 2.2px),
          radial-gradient(circle, rgba(255,255,255,0.30) 0.9px, transparent 2.0px)
        `,
        backgroundSize: "170px 170px, 260px 260px, 340px 340px",
        backgroundPosition: "0 0, 90px 140px, 40px 50px",
        filter: "blur(0.2px)",
        animation: "snowDrift 13s linear infinite",
        "@keyframes snowDrift": {
          from: { transform: "translateY(-60px)" },
          to: { transform: "translateY(60px)" },
        },
      }}
    />
  );
}

function SnowOverlayFast() {
  // a second layer to make it feel “alive”
  return (
    <Box
      aria-hidden
      sx={{
        pointerEvents: "none",
        position: "fixed",
        inset: 0,
        zIndex: 3,
        opacity: 0.14,
        backgroundImage: `
          radial-gradient(circle, rgba(255,255,255,0.55) 1.0px, transparent 2.2px),
          radial-gradient(circle, rgba(255,255,255,0.35) 0.9px, transparent 2.0px)
        `,
        backgroundSize: "120px 120px, 210px 210px",
        backgroundPosition: "20px 30px, 80px 90px",
        animation: "snowDriftFast 8s linear infinite",
        "@keyframes snowDriftFast": {
          from: { transform: "translateY(-75px)" },
          to: { transform: "translateY(75px)" },
        },
      }}
    />
  );
}

export default function SeasonalShell({
  children,

}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  return (
    <Box sx={{ position: "relative", minHeight: "100vh" }}>
      {/* ✅ Behind everything */}
      <AuroraBackground />

      {/* ✅ Winter vibes (toggle) */}
      {HOLIDAY_MODE ? (
        <>
        {/* ADS BLOCK */}
        <Box sx={{ mt: { xs: 1, md: 1 } }}>
            <Box
              sx={{
                borderRadius: { xs: 2, md: 3 },
                overflow: "hidden",
                border: "1px solid rgba(244,246,248,0.10)",
                background: "rgba(255,255,255,0.02)",
                p: { md: 1 },
              }}
            >
              <AdBanner />
            </Box>
          </Box>
          <FrostVignette />
          <SnowOverlay />
          <SnowOverlayFast />
        </>
      ) : null}

    

      {/* ✅ Content above overlays */}
      <Box sx={{ position: "relative", zIndex: 5 }}>{children}</Box>
    </Box>
  );
}
