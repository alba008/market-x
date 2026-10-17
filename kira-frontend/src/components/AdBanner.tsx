import { useEffect } from "react";
import { Box, Typography } from "@mui/material";

type AdBannerProps = {
  maxWidth?: number | { xs?: number | string; sm?: number | string; md?: number | string };
};

export default function AdBanner({
  maxWidth = { xs: "100%", sm: 520, md: 728 },
}: AdBannerProps) {
  useEffect(() => {
    try {
      // @ts-ignore
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // ignore (adblock/dev)
    }
  }, []);

  return (
    <Box
      sx={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
        px: { xs: 0, sm: 1 },
        py: 1,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth,
          overflow: "hidden",
          borderRadius: 2,
          minHeight: { xs: 100, sm: 110, md: 130 },
          background: "#FFFFFF",
          border: "1px solid #E4E7EC",
          boxShadow: "0 8px 30px rgba(17,24,39,.045)",
          p: { xs: 1.5, md: 2 },
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
      <Typography
        sx={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: 1.8,
          color: "#858585",
          textAlign: "center",
          textTransform: "uppercase",
        }}
      >
        Advertisement
      </Typography>
      <Box
        component="ins"
        className="adsbygoogle"
        sx={{
          display: "block",
          width: "100%",
          minHeight: { xs: 65, sm: 75, md: 95 },
          flexGrow: 1,
        }}
        data-ad-client="ca-pub-9720126881739488"
        data-ad-slot="1536682567"

        // 🔥 CHANGE THIS
        data-ad-format="fluid"
        data-ad-layout-key="-gw-3+1f-3d+2z"
      />
      </Box>
    </Box>
  );
}