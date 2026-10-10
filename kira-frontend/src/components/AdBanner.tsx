import { useEffect } from "react";
import { Box } from "@mui/material";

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
        px: 1,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth,
          overflow: "hidden",
          borderRadius: 2,

          // 🔥 HEIGHT CONTROL (KEY PART)
          height: { xs: 70, sm: 70, md: 90 },

          // subtle styling (optional but premium)
          background: "#FAFAFA",
          border: "1px solid #E5E7EB",
        }}
      >
      <Box
        component="ins"
        className="adsbygoogle"
        sx={{
          display: "block",
          width: "100%",
          height: "100%",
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