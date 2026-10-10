// src/components/SpecTile.tsx
import { Box, Typography } from "@mui/material";
import React from "react";

type Props = {
  label: string;
  value?: string | null;
  icon: React.ReactNode;
  title?: string;
};

export default function SpecTile({ label, value, icon, title }: Props) {
  const v = (value ?? "").toString().trim();
  if (!v) return null;

  return (
    <Box
      sx={{
        borderRadius: 1.5,
        border: "1px solid rgba(245,222,179,.18)",
        bgcolor: "rgba(14,15,18,.55)",
        px: 2,
        py: 1.5,
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        transition: "transform .2s ease, border-color .2s ease",
        "&:hover": {
          transform: "translateY(-2px)",
          borderColor: "rgba(245,222,179,.38)",
        },
      }}
      title={title}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          display: "grid",
          placeItems: "center",
          bgcolor: "rgba(245,222,179,.10)",
          border: "1px solid rgba(245,222,179,.18)",
          color: "#f5deb3",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ opacity: 0.75, display: "block" }}>
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 900,
            color: "rgba(255,255,255,.92)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {v}
        </Typography>
      </Box>
    </Box>
  );
}
