import { useState } from "react";
import { Box, Card, Typography } from "@mui/material";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import { useNavigate } from "react-router-dom";

type Category = { id: string; name: string; slug: string };
const images: { match: RegExp; path: string; fallback: string }[] = [
  { match: /vehicle|car|automotive|motor/i, path: "/categories/vehicles.jpg", fallback: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=720&q=80" },
  { match: /machine|equipment|agricultur/i, path: "/categories/heavy-machines.jpg", fallback: "https://images.unsplash.com/photo-1531835551805-16d864c8d311?w=720&q=80" },
  { match: /property|real.estate|housing/i, path: "/categories/realestate.jpg", fallback: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=720&q=80" },
  { match: /electronic|phone|computer/i, path: "/categories/electronics.jpg", fallback: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=720&q=80" },
  { match: /job|service|business/i, path: "/categories/jobs.jpg", fallback: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=720&q=80" },
  { match: /fashion|clothing|retail/i, path: "/categories/fashion.jpg", fallback: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=720&q=80" },
  { match: /mineral|gold|gem/i, path: "/categories/minerals.jpg", fallback: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=720&q=80" },
];
function Tile({ category }: { category: Category }) {
  const navigate = useNavigate();
  const match = images.find((item) => item.match.test(category.slug + " " + category.name));
  const [url, setUrl] = useState(match?.path || "");
  const [fallbackUsed, setFallbackUsed] = useState(false);
  return <Card component="button" onClick={() => navigate(`/marketplace?category=${encodeURIComponent(category.slug)}`)} sx={{ p: 0, textAlign: "left", borderRadius: 2, width: "100%", minWidth: 0, overflow: "hidden", cursor: "pointer", border: "1px solid #e4e4e4", bgcolor: "white", font: "inherit", transition: "transform .2s", "&:hover": { transform: "translateY(-3px)" } }}>
    <Box sx={{ height: { xs: 94, sm: 112, md: 125 }, bgcolor: "#ededed", position: "relative", display: "grid", placeItems: "center" }}>
      <CategoryRoundedIcon sx={{ color: "#8a8a8a", fontSize: 35 }} />
      {url && <Box component="img" src={url} alt={category.name} loading="lazy" onError={() => { if (!fallbackUsed && match?.fallback) { setUrl(match.fallback); setFallbackUsed(true); } else setUrl(""); }} sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
    </Box>
    <Box sx={{ p: { xs: 1, md: 1.4 } }}><Typography sx={{ fontSize: { xs: 12, md: 14 }, fontWeight: 800, color: "#171717", lineHeight: 1.3 }}>{category.name}</Typography></Box>
  </Card>;
}
export default function MarketCategoryTiles({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;
  return <Box sx={{ display: "grid", gridAutoFlow: { xs: "column", md: "row" }, gridAutoColumns: { xs: "minmax(140px,44%)", sm: "minmax(160px,30%)", md: "auto" }, gridTemplateColumns: { md: "repeat(5,minmax(0,1fr))" }, gap: { xs: 1.2, md: 2 }, overflowX: { xs: "auto", md: "visible" }, scrollSnapType: { xs: "x mandatory", md: "none" }, pb: { xs: 1.5, md: 0 }, scrollbarWidth: "thin" }}>
    {categories.map((category) => <Box key={category.id} sx={{ scrollSnapAlign: "start" }}><Tile category={category} /></Box>)}
  </Box>;
}
