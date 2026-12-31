// src/components/SurfaceCard.tsx
import { Card } from "@mui/material";
import type { CardProps } from "@mui/material";

export default function SurfaceCard(props: CardProps) {
  const { sx, ...rest } = props;

  return (
    <Card
      elevation={0}
      {...rest}
      sx={{
        borderRadius: 1,
        border: "1px solid rgba(255,255,255,.08)",
        bgcolor: "rgba(20,20,25,0.65)",
        backdropFilter: "blur(10px)",
        ...sx,
      }}
    />
  );
}
