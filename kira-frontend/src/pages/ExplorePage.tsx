// src/pages/ExplorePage.tsx
import { useMemo, useState } from "react";
import { gql, useQuery } from "urql";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";

import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import DevicesOtherRoundedIcon from "@mui/icons-material/DevicesOtherRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import ConstructionRoundedIcon from "@mui/icons-material/ConstructionRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import WorkRoundedIcon from "@mui/icons-material/WorkRounded";
import ChairRoundedIcon from "@mui/icons-material/ChairRounded";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";

// ✅ Ads banner component (contains the Google Ads code)
import AdBanner from "../components/AdBanner";

const CATEGORIES_QUERY = gql`
  query Categories {
    categories {
      id
      name
      slug
    }
  }
`;

const LISTINGS_PAGE_QUERY = gql`
  query ListingsPage($filters: ListingsFilterInput, $pagination: PaginationInput) {
    listingsPage(filters: $filters, pagination: $pagination) {
      totalCount
      results {
        id
        title
        price
        currency
        city
        region
        country
        isFeatured
        createdAt
        images {
          id
          isCover
          sortOrder
          imageUrl
          thumbnailUrl
        }
      }
    }
  }
`;

function money(n: unknown, currency = "USD") {
  if (n == null) return "—";
  const val = Number(n);
  if (!Number.isFinite(val)) return String(n);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(val);
  } catch {
    return `${currency} ${val}`;
  }
}

function resolveMediaUrl(raw?: string | null) {
  const url = (raw || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;

  const env = (import.meta as any).env || {};
  const baseExplicit = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || "").trim();
  const gqlUrl = String(env.VITE_GRAPHQL_URL || "").trim();
  const derivedBase = gqlUrl ? gqlUrl.replace(/\/graphql\/?$/i, "") : "";

  const base = baseExplicit || (derivedBase && /^https?:\/\//i.test(derivedBase) ? derivedBase : "");
  let path = url;
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.startsWith("/media/") && !path.startsWith("/uploads/") && !path.startsWith("/static/")) {
    path = `/media${path}`;
  }
  if (!base) return path;
  return `${base.replace(/\/+$/, "")}${path}`;
}

function pickCoverImage(images: any[] | null | undefined) {
  const imgs = Array.isArray(images) ? images : [];
  const sorted = [...imgs].sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0));
  const cover =
    sorted.find((im) => Boolean(im?.isCover) && (im?.thumbnailUrl || im?.imageUrl)) ||
    sorted.find((im) => im?.thumbnailUrl || im?.imageUrl) ||
    sorted[0];
  const raw = cover?.thumbnailUrl || cover?.imageUrl || "";
  return resolveMediaUrl(raw);
}

const CATEGORY_VISUALS: Record<string, { Icon: any; glow: string; ring: string; img?: string }> = {
  vehicles: { Icon: DirectionsCarRoundedIcon, glow: "rgba(201,162,77,.20)", ring: "rgba(245,222,179,.55)", img: "/categories/vehicles.jpg" },
  electronics: { Icon: DevicesOtherRoundedIcon, glow: "rgba(100,210,255,.18)", ring: "rgba(100,210,255,.55)", img: "/categories/electronics.jpg" },
  real_estate: { Icon: ApartmentRoundedIcon, glow: "rgba(125,245,180,.16)", ring: "rgba(125,245,180,.55)", img: "/categories/realestate.jpg" },
  heavy_machines: { Icon: ConstructionRoundedIcon, glow: "rgba(255,190,120,.16)", ring: "rgba(255,190,120,.55)", img: "/categories/heavy_machines.jpg" },
  jobs: { Icon: WorkRoundedIcon, glow: "rgba(255,180,110,.16)", ring: "rgba(255,180,110,.50)", img: "/categories/jobs.jpg" },
  fashion: { Icon: ShoppingBagRoundedIcon, glow: "rgba(255,120,210,.16)", ring: "rgba(255,120,210,.50)", img: "/categories/fashion.jpg" },
  furniture: { Icon: ChairRoundedIcon, glow: "rgba(200,160,120,.16)", ring: "rgba(200,160,120,.50)", img: "/categories/furniture.jpg" },
  realestate: { Icon: HomeRoundedIcon, glow: "rgba(125,245,180,.16)", ring: "rgba(125,245,180,.55)", img: "/categories/realestate.jpg" },
  default: { Icon: MoreHorizRoundedIcon, glow: "rgba(245,222,179,.14)", ring: "rgba(245,222,179,.40)", img: "/categories/default.jpg" },
};

function CategoryOrb({
  name,
  slug,
  active,
  onClick,
}: {
  name: string;
  slug: string;
  active: boolean;
  onClick: () => void;
}) {
  const v = CATEGORY_VISUALS[slug] || CATEGORY_VISUALS.default;
  const Icon = v.Icon;

  return (
    <Box
      onClick={onClick}
      role="button"
      tabIndex={0}
      sx={{ cursor: "pointer", userSelect: "none", width: { xs: 92, sm: 104, md: 118 }, textAlign: "center" }}
    >
      <Box
        sx={{
          width: { xs: 72, sm: 80, md: 92 },
          height: { xs: 72, sm: 80, md: 92 },
          mx: "auto",
          borderRadius: 999,
          position: "relative",
          overflow: "hidden",
          border: active ? `2px solid ${v.ring}` : "1px solid rgba(244,246,248,0.14)",
          boxShadow: active ? `0 0 22px ${v.glow}` : "0 10px 26px rgba(0,0,0,0.35)",
          bgcolor: "rgba(255,255,255,.04)",
          backgroundImage: v.img ? `url("${v.img}")` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.15) 0%, rgba(0,0,0,.58) 80%, rgba(0,0,0,.72) 100%)" }} />
        <Box
          sx={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%,-50%)",
            width: { xs: 32, sm: 36, md: 40 },
            height: { xs: 32, sm: 36, md: 40 },
            borderRadius: 999,
            display: "grid",
            placeItems: "center",
            bgcolor: active ? "rgba(245,222,179,.16)" : "rgba(255,255,255,.10)",
            border: "1px solid rgba(255,255,255,.14)",
            color: active ? "#f5deb3" : "rgba(244,246,248,.92)",
            backdropFilter: "blur(10px)",
          }}
        >
          <Icon fontSize="small" />
        </Box>
      </Box>

      <Typography
        sx={{
          mt: 0.75,
          fontSize: { xs: 12, md: 13 },
          fontWeight: 900,
          color: active ? "#f5deb3" : "rgba(244,246,248,.92)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
        title={name}
      >
        {name}
      </Typography>
    </Box>
  );
}

export default function ExplorePage() {
  const nav = useNavigate();

  const [q, setQ] = useState("");
  const [categorySlug, setCategorySlug] = useState<string>("");

  const [{ data: catsData, fetching: catsLoading, error: catsError }] = useQuery({
    query: CATEGORIES_QUERY,
    requestPolicy: "cache-and-network",
  });
  const categories = catsData?.categories ?? [];

  const featuredVars = useMemo(
    () => ({
      filters: {
        q: q.trim() ? q.trim() : null,
        categorySlug: categorySlug || null,
        featuredOnly: true,
      },
      pagination: { limit: 12, offset: 0 },
    }),
    [q, categorySlug]
  );

  const [{ data: featuredData, fetching: featuredLoading, error: featuredError }] = useQuery({
    query: LISTINGS_PAGE_QUERY,
    variables: featuredVars,
    requestPolicy: "cache-and-network",
  });

  const discoverVars = useMemo(
    () => ({
      filters: {
        q: q.trim() ? q.trim() : null,
        categorySlug: categorySlug || null,
      },
      pagination: { limit: 9, offset: 0 },
    }),
    [q, categorySlug]
  );

  const [{ data: discoverData, fetching: discoverLoading, error: discoverError }] = useQuery({
    query: LISTINGS_PAGE_QUERY,
    variables: discoverVars,
    requestPolicy: "cache-and-network",
  });

  const featuredItems = featuredData?.listingsPage?.results ?? [];
  const discoverItems = discoverData?.listingsPage?.results ?? [];

  const selectedCategoryName = useMemo(() => {
    if (!categorySlug) return "All categories";
    return categories.find((c: any) => c.slug === categorySlug)?.name || categorySlug;
  }, [categorySlug, categories]);

  const quickChips = [
    { label: "Featured", qs: "featuredOnly=1" },
    { label: "Toyota", qs: "q=Toyota" },
    { label: "Honda", qs: "q=Honda" },
    { label: "Under $10k", qs: "priceMax=10000" },
    { label: "Under $20k", qs: "priceMax=20000" },
  ];

  const goToListings = (extra?: string) => {
    const parts: string[] = [];
    if (q.trim()) parts.push(`q=${encodeURIComponent(q.trim())}`);
    if (categorySlug) parts.push(`category=${encodeURIComponent(categorySlug)}`);
    if (extra) parts.push(extra);
    nav(`/listings${parts.length ? `?${parts.join("&")}` : ""}`);
  };

  return (
    <Container sx={{ py: { xs: 2, md: 4 } }}>
      {/* ✅ ADS AT THE TOP (no logic changed) */}
      <Box sx={{ mb: { xs: 1.5, md: 2.5 } }}>
        <AdBanner />
      </Box>

      <Card
        sx={{
          borderRadius: { xs: 2, md: 4 },
          overflow: "hidden",
          border: "1px solid rgba(244,246,248,0.10)",
          background:
            "radial-gradient(1200px 450px at 15% -10%, rgba(201,162,77,0.18), rgba(0,0,0,0) 55%), linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
        }}
      >
        <CardContent sx={{ p: { xs: 1.5, md: 3 } }}>
          <Stack spacing={1.2}>
            <Stack spacing={0.3}>
              <Typography sx={{ fontWeight: 1000, fontSize: { xs: 22, md: 30 } }}>Explore</Typography>
              <Typography color="text.secondary">
              </Typography>
            </Stack>

            <TextField
              fullWidth
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search listings…"
              onKeyDown={(e) => {
                if (e.key === "Enter") goToListings();
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button variant="contained" onClick={() => goToListings()} endIcon={<ArrowForwardRoundedIcon />} sx={{ fontWeight: 950 }}>
                Search
              </Button>
              <Button variant="outlined" onClick={() => nav("/listings")} sx={{ fontWeight: 900 }}>
                Browse all
              </Button>
              <Chip
                label={selectedCategoryName}
                onDelete={categorySlug ? () => setCategorySlug("") : undefined}
                sx={{
                  alignSelf: { xs: "flex-start", sm: "center" },
                  bgcolor: categorySlug ? "rgba(201,162,77,0.12)" : "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(244,246,248,0.12)",
                }}
              />
            </Stack>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {quickChips.map((c) => (
                <Chip
                  key={c.label}
                  label={c.label}
                  onClick={() => {
                    const parts: string[] = [];
                    if (categorySlug) parts.push(`category=${encodeURIComponent(categorySlug)}`);
                    parts.push(c.qs);
                    nav(`/listings?${parts.join("&")}`);
                  }}
                />
              ))}
            </Stack>

            {catsError ? <Alert severity="error">Categories failed: {catsError.message}</Alert> : null}

            <Box
              sx={{
                display: "flex",
                gap: 1.1,
                overflowX: "auto",
                pb: 0.5,
                "&::-webkit-scrollbar": { height: 6 },
                "&::-webkit-scrollbar-thumb": { backgroundColor: "rgba(244,246,248,0.18)", borderRadius: 999 },
              }}
            >
              <CategoryOrb name="All" slug="" active={!categorySlug} onClick={() => setCategorySlug("")} />

              {catsLoading
                ? Array.from({ length: 7 }).map((_, i) => (
                    <Box key={i} sx={{ width: 92, textAlign: "center", opacity: 0.55 }}>
                      <Box sx={{ width: 72, height: 72, mx: "auto", borderRadius: 999, border: "1px solid rgba(244,246,248,0.10)", bgcolor: "rgba(255,255,255,0.05)" }} />
                      <Box sx={{ mt: 0.75, mx: "auto", width: 62, height: 9, borderRadius: 999, bgcolor: "rgba(255,255,255,0.06)" }} />
                    </Box>
                  ))
                : categories.map((c: any) => (
                    <CategoryOrb key={c.slug} name={c.name} slug={c.slug} active={categorySlug === c.slug} onClick={() => setCategorySlug(c.slug)} />
                  ))}
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* FEATURED STRIP */}
      <Stack sx={{ mt: 3 }} spacing={1.2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack spacing={0.2}>
            <Typography sx={{ fontWeight: 1000, fontSize: { xs: 18, md: 20 } }}>Featured</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 13 }}>
            </Typography>
          </Stack>
          <Button onClick={() => goToListings("featuredOnly=1")} endIcon={<ArrowForwardRoundedIcon />} sx={{ fontWeight: 950 }}>
            See all
          </Button>
        </Stack>

        {featuredError ? <Alert severity="error">{featuredError.message}</Alert> : null}

        <Box
          sx={{
            display: "flex",
            gap: 2,
            overflowX: "auto",
            pb: 1,
            scrollSnapType: "x mandatory",
            "&::-webkit-scrollbar": { height: 10 },
            "&::-webkit-scrollbar-thumb": { background: "rgba(244,246,248,0.18)", borderRadius: 999 },
          }}
        >
          {(featuredLoading ? Array.from({ length: 6 }) : featuredItems).map((it: any, idx: number) => {
            if (featuredLoading) {
              return (
                <Card key={`skf-${idx}`} sx={{ minWidth: { xs: 280, sm: 320 }, borderRadius: 3, overflow: "hidden" }}>
                  <Skeleton variant="rectangular" height={190} />
                  <CardContent>
                    <Skeleton width="70%" />
                    <Skeleton width="40%" />
                  </CardContent>
                </Card>
              );
            }

            const img = pickCoverImage(it?.images);
            const title = it?.title || "Listing";
            const loc = `${it?.country || "—"}${it?.region ? `, ${it.region}` : ""}`;

            return (
              <Card
                key={it?.id ?? `f-${idx}`}
                sx={{
                  minWidth: { xs: 280, sm: 320, md: 360 },
                  maxWidth: 420,
                  flex: "0 0 auto",
                  scrollSnapAlign: "start",
                  borderRadius: 3,
                  overflow: "hidden",
                  border: "1px solid rgba(244,246,248,0.10)",
                  background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
                  cursor: "pointer",
                }}
                onClick={() => nav(`/listing/${it.id}`)}
              >
                <Box
                  sx={{
                    height: 190,
                    backgroundColor: "rgba(255,255,255,0.04)",
                    backgroundImage: img ? `url("${img}")` : "none",
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    position: "relative",
                  }}
                >
                  <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.00) 45%, rgba(0,0,0,0.70) 100%)" }} />
                  <Chip
                    size="small"
                    icon={<LocalFireDepartmentRoundedIcon fontSize="small" />}
                    label="Featured"
                    sx={{
                      position: "absolute",
                      left: 10,
                      top: 10,
                      bgcolor: "rgba(201,162,77,0.18)",
                      border: "1px solid rgba(201,162,77,0.25)",
                      color: "rgba(244,246,248,0.95)",
                      "& .MuiChip-icon": { color: "#C9A24D" },
                      height: 24,
                    }}
                  />
                </Box>

                <CardContent sx={{ p: 1.8 }}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 950, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</Typography>
                    <Typography sx={{ fontWeight: 950 }}>{money(it?.price, it?.currency || "USD")}</Typography>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <PlaceRoundedIcon sx={{ fontSize: 16, opacity: 0.75 }} />
                      <Typography color="text.secondary" sx={{ fontSize: 12.5 }}>{loc}</Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Stack>

      <Divider sx={{ my: 3 }} />

      {/* DISCOVER GRID */}
      <Stack spacing={1.2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography sx={{ fontWeight: 1000, fontSize: { xs: 18, md: 20 } }}>Discover</Typography>
          <Button onClick={() => goToListings()} endIcon={<ArrowForwardRoundedIcon />} sx={{ fontWeight: 950 }}>
            View all
          </Button>
        </Stack>

        {discoverError ? <Alert severity="error">{discoverError.message}</Alert> : null}

        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))" } }}>
          {(discoverLoading ? Array.from({ length: 6 }) : discoverItems.slice(0, 6)).map((it: any, idx: number) => {
            if (discoverLoading) {
              return (
                <Card key={`skd-${idx}`} sx={{ borderRadius: 3, overflow: "hidden" }}>
                  <Skeleton variant="rectangular" height={170} />
                  <CardContent>
                    <Skeleton width="70%" />
                    <Skeleton width="45%" />
                  </CardContent>
                </Card>
              );
            }

            const img = pickCoverImage(it?.images);
            const title = it?.title || "Listing";
            const loc = `${it?.city || "—"}${it?.region ? `, ${it.region}` : ""}`;

            return (
              <Card
                key={it?.id ?? `d-${idx}`}
                sx={{
                  borderRadius: 3,
                  overflow: "hidden",
                  border: "1px solid rgba(244,246,248,0.10)",
                  background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
                  cursor: "pointer",
                }}
                onClick={() => nav(`/listing/${it.id}`)}
              >
                <Box sx={{ height: 200, backgroundColor: "rgba(255,255,255,0.04)", backgroundImage: img ? `url("${img}")` : "none", backgroundSize: "cover", backgroundPosition: "center" }} />
                <CardContent sx={{ p: 1.8 }}>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 950, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</Typography>
                    <Typography sx={{ fontWeight: 950 }}>{money(it?.price, it?.currency || "USD")}</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 12.5 }}>{loc}</Typography>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      </Stack>
    </Container>
  );
}
