import { useEffect, useState, type FormEvent } from "react";
import { Box, Button, Container, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

const GOLD = "#171717";

type Props = {
  title: string;
  subtitle: string;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  imageUrl?: string;
  imageUrls?: string[];
  compact?: boolean;
};

/** Shared hero geometry, typography and search across home and browse pages. */
export default function UnifiedMarketHero({ title, subtitle, query, onQueryChange, onSearch, imageUrl, imageUrls, compact = false }: Props) {
  const images = [...new Set((imageUrls?.length ? imageUrls : [imageUrl]).filter((url): url is string => Boolean(url)))];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { setActive(0); }, [images.join("|")]);
  useEffect(() => {
    if (images.length < 2 || paused || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const timer = window.setInterval(() => setActive((previous) => (previous + 1) % images.length), 6500);
    return () => window.clearInterval(timer);
  }, [images.length, paused]);
  return (
    <Box onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} sx={{ position: "relative", minHeight: { xs: compact ? 400 : 510, sm: compact ? 450 : 590, md: compact ? 530 : 690 }, display: "flex", alignItems: "center", bgcolor: "#1c1c1c", overflow: "hidden" }}>
      {images.map((image, index) => (
        <Box key={image} sx={{ position: "absolute", inset: 0, backgroundImage: `url("${image}")`, backgroundSize: "cover", backgroundRepeat: "no-repeat", backgroundPosition: { xs: "center 42%", sm: "center 45%", md: "center 50%" }, opacity: index === active ? 1 : 0, transition: "opacity 1100ms ease-in-out", transform: "scale(1.08)" }} />
      ))}
      <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.46) 48%,rgba(0,0,0,.10) 100%),linear-gradient(0deg,rgba(0,0,0,.22),transparent 55%)" }} />
      <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1, py: { xs: 5, md: 7 } }}>
        <Stack spacing={2} sx={{ maxWidth: 650 }}>
          <Typography sx={{ color: "#E5E5E5", fontWeight: 800, letterSpacing: 2, fontSize: 11 }}>MAKUTANONI MARKETPLACE</Typography>
          <Typography component="h1" sx={{ color: "white", fontWeight: 900, fontSize: { xs: compact ? 34 : 38, md: compact ? 44 : 50 }, letterSpacing: "-.05em", lineHeight: 1.08 }}>{title}</Typography>
          <Typography sx={{ color: "rgba(255,255,255,.88)", fontSize: { xs: 14, md: 15 }, lineHeight: 1.7, maxWidth: 560 }}>{subtitle}</Typography>
          <Box component="form" onSubmit={onSearch} sx={{ display: "flex", gap: 1, flexDirection: { xs: "column", sm: "row" }, maxWidth: 590, bgcolor: { sm: "white" }, p: { sm: .8 }, borderRadius: 2, boxShadow: "0 12px 35px rgba(0,0,0,.17)" }}>
            <TextField fullWidth size="medium" placeholder="What are you looking for?" aria-label="Search marketplace" value={query} onChange={(e) => onQueryChange(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon sx={{ color: "#667085" }} /></InputAdornment> }} sx={{ bgcolor: "white", borderRadius: 1.5, "& fieldset": { border: { sm: "none" } } }} />
            <Button type="submit" variant="contained" startIcon={<SearchRoundedIcon />} sx={{ bgcolor: GOLD, color: "#fff", px: 3, py: 1.4, fontWeight: 800, whiteSpace: "nowrap", "&:hover": { bgcolor: "#3d3d3d" } }}>Search Deals</Button>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
