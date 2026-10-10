// src/components/MarketplaceHero.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "urql";
import { Box, Chip, Container, Stack, Typography, Skeleton,} from "@mui/material";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";


const GOLD = "#C9A24D";
const TEXT = "rgba(244,246,248,.96)";
const BORDER = "rgba(244,246,248,.12)";

const DEBUG_MEDIA =
  String((import.meta as any).env?.VITE_DEBUG_MEDIA ?? "false").toLowerCase() === "true";

/**
 * ✅ V1 schema (current backend):
 * - listingsPage
 * - ListingsFilterInput
 */
const HERO_FEATURED_QUERY = `
query HeroFeatured($limit: Int!, $offset: Int!, $filters: ListingsFilterInput) {
  listingsPage(pagination: { limit: $limit, offset: $offset }, filters: $filters) {
    totalCount
    results {
      id
      title
      slug
      price
      currency
      city
      region
      country
      isFeatured
      images { thumbnailUrl imageUrl isCover sortOrder }
    }
  }
}
`;

type HeroImage = {
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  isCover?: boolean | null;
  sortOrder?: number | null;
};

type HeroListing = {
  id: string;
  title?: string | null;
  slug?: string | null;
  price?: number | string | null;
  currency?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  isFeatured?: boolean | null;
  images?: HeroImage[] | null;
};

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

/**
 * ✅ Robust media URL resolver
 */
function resolveMediaUrl(raw?: string | null) {
  const raw0 = (raw || "").trim();
  if (!raw0) return "";
  if (/^https?:\/\//i.test(raw0)) return raw0;

  let path = raw0;
  if (!path.startsWith("/")) path = `/${path}`;

  const env = (import.meta as any).env || {};
  const explicitBase = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || "").trim();

  const gql = String(env.VITE_GRAPHQL_URL || "").trim();
  const derivedBase = gql ? gql.replace(/\/graphql\/?$/i, "") : "";
  const base = explicitBase || (derivedBase && /^https?:\/\//i.test(derivedBase) ? derivedBase : "");

  const knownPrefix =
    path.startsWith("/media/") || path.startsWith("/uploads/") || path.startsWith("/static/");

  if (!knownPrefix) path = `/media${path}`;

  if (!base) return path;
  return `${base.replace(/\/+$/, "")}${path}`;
}

function pickBestImage(images?: HeroImage[] | null) {
  const imgs = Array.isArray(images) ? images : [];
  const sorted = [...imgs].sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0));

  const coverImg = sorted.find((im) => im?.isCover && im?.imageUrl)?.imageUrl;
  if (coverImg) return resolveMediaUrl(coverImg);

  const anyImg = sorted.find((im) => im?.imageUrl)?.imageUrl;
  if (anyImg) return resolveMediaUrl(anyImg);

  const coverThumb = sorted.find((im) => im?.isCover && im?.thumbnailUrl)?.thumbnailUrl;
  if (coverThumb) return resolveMediaUrl(coverThumb);

  const anyThumb = sorted.find((im) => im?.thumbnailUrl)?.thumbnailUrl;
  if (anyThumb) return resolveMediaUrl(anyThumb);

  return "";
}

export default function MarketplaceHero() {
  const [i, setI] = useState(0);

  // ✅ track image load state
  const [imgLoad, setImgLoad] = useState<"idle" | "ok" | "error">("idle");
  const [imgErr, setImgErr] = useState<string>("");

  const variables = useMemo(() => ({ limit: 10, offset: 0, filters: { featuredOnly: true } }), []);

  const [{ data, fetching, error }, reexec] = useQuery({
    query: HERO_FEATURED_QUERY,
    variables,
    requestPolicy: "network-only",
  });

  const featured: HeroListing[] = data?.listingsPage?.results ?? [];

  const featuredKey = useMemo(() => featured.map((x) => x?.id).filter(Boolean).join("|"), [featured]);

  useEffect(() => setI(0), [featuredKey]);

  useEffect(() => {
    if (featured.length <= 1) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % featured.length), 4800);
    return () => window.clearInterval(t);
  }, [featured.length]);

  const pollingRef = useRef<number | null>(null);
  useEffect(() => {
    pollingRef.current = window.setInterval(() => reexec({ requestPolicy: "network-only" }), 9000);
    return () => {
      if (pollingRef.current) window.clearInterval(pollingRef.current);
      pollingRef.current = null;
    };
  }, [reexec]);

  const active = featured.length ? featured[Math.min(i, featured.length - 1)] : null;
  const heroImg = active ? pickBestImage(active.images) : "";

  useEffect(() => {
    setImgLoad("idle");
    setImgErr("");
  }, [heroImg, active?.id]);

  useEffect(() => {
    if (!DEBUG_MEDIA) return;
    // eslint-disable-next-line no-console
    console.log("[Hero] gqlError:", error?.message || null);
    // eslint-disable-next-line no-console
    console.log("[Hero] featured:", featured.length, featured.map((x) => x.id));
    // eslint-disable-next-line no-console
    console.log("[Hero] active:", active?.id, active?.title);
    // eslint-disable-next-line no-console
    console.log("[Hero] raw images:", active?.images);
    // eslint-disable-next-line no-console
    console.log("[Hero] resolved heroImg:", heroImg);
  }, [error?.message, featuredKey, active?.id, heroImg]);

  return (
    <Box
      sx={{
        position: "relative",
        borderBottom: `1px solid ${BORDER}`,
        overflow: "hidden",
        bgcolor: "#0F131A",
      }}
    >
      {/* background image */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: heroImg ? `url("${heroImg}")` : "none",
          backgroundSize: { xs: "cover", sm: "cover", md: "contain" },
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
          transform: "none",
          opacity: 0.5,
          filter: "contrast(1.52) saturate(1.08)",
        }}
      />

      {/* Probe image load */}
      {heroImg ? (
        <Box
          component="img"
          src={heroImg}
          alt=""
          aria-hidden
          onLoad={() => setImgLoad("ok")}
          onError={() => {
            setImgLoad("error");
            setImgErr("Image failed to load (check DevTools → Network for 404/CORS).");
          }}
          sx={{ position: "absolute", width: 1, height: 2, opacity: 0.5, pointerEvents: "none" }}
        />
      ) : null}

      {/* overlay */}
     

<Container
  sx={{
    position: "relative",
    py: { xs: 3, sm: 4, md: 6 },
    minHeight: { xs: 280, sm: 320, md: 420 },
    display: "flex",
    alignItems: "stretch", // ✅ let us control vertical placement
  }}
>
  <Box
    sx={{
      width: "100%",
      maxWidth: 980,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between", // ✅ top / middle / bottom
      minHeight: { xs: 280, sm: 320, md: 420 },
    }}
  >
    {/* TOP: Debug + Featured pill */}
    <Box>
      {DEBUG_MEDIA ? (
        <Box
          sx={{
            mb: 1.2,
            p: 1.2,
            borderRadius: 1,
            border: "1px solid rgba(244,246,248,0.16)",
            background: "rgba(0,0,0,0.65)",
            color: "rgba(244,246,248,0.92)",
            fontSize: 12,
            maxWidth: 560,
          }}
        >
          <div>
            <b>Hero Debug</b>
          </div>
          <div>
            fetching: {String(fetching)} | gqlError: {error?.message || "none"}
          </div>
          <div>featuredCount: {featured.length}</div>
          <div>activeId: {active?.id || "none"}</div>
          <div>heroImg: {heroImg || "EMPTY"}</div>
          <div>
            imgLoad: {imgLoad}
            {imgErr ? ` • ${imgErr}` : ""}
          </div>
        </Box>
      ) : null}

      <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
        <Chip
          icon={<LocalFireDepartmentRoundedIcon fontSize="small" />}
          label="Featured"
          size="small"
          sx={{
            bgcolor: "rgba(201,162,77,.18)",
            border: "1px solid rgba(201,162,77,.26)",
            color: TEXT,
            fontWeight: 900,
            ".MuiChip-icon": { color: GOLD },
          }}
        />
      </Stack>
    </Box>
    {/* HERO CONTENT */}
    <Box
     sx={{
    position: "absolute",
    inset: 0,
    zIndex: 3,
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    alignItems: "flex-start",
    px: { xs: 2, sm: 4, md: 6 },
    pb: { xs: 2, sm: 3, md: 5 },
    background:
      "linear-gradient(to top, rgba(0,0,0,.78) 0%, rgba(0,0,0,.45) 35%, rgba(0,0,0,.12) 65%, rgba(0,0,0,.04) 100%)",
  }}
>
  {/* TITLE + PRICE */}
  <Box
    sx={{
      maxWidth: { xs: "95%", md: 620 },
    }}
  >
    <Typography
      sx={{
        color: TEXT,
        fontWeight: 1000,
        lineHeight: 1.02,
        letterSpacing: 0.1,
        fontSize: {
          xs: 12,
          sm: 18,
          md: 24,
          lg: 24,
        },
        textShadow: "0 6px 24px rgba(0,0,0,0.65)",
        overflow: "hidden",
        textOverflow: "ellipsis",
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical",
      }}
    >
      {fetching && !featured.length ? (
        <Skeleton
          width={420}
          sx={{ bgcolor: "rgba(255,255,255,.18)" }}
        />
      ) : (
        active?.title || "Discover premium listings"
      )}
    </Typography>

    <Typography
      sx={{
        mt: 1,
        color: TEXT,
        fontWeight: 1000,
        lineHeight: 1,
        fontSize: {
          xs: 12,
          sm: 20,
          md: 24,
          lg: 24
        },
        textShadow: "0 4px 18px rgba(0,0,0,.55)",
      }}
    >
      {active?.price != null
        ? money(active.price, active.currency || "USD")
        : "Browse top featured listings"}
    </Typography>
  </Box>
</Box>
</Box>
</Container>


      {/* target for smooth scroll from hero button */}
      <Box data-hero-target="marketplace-filters" sx={{ position: "absolute", bottom: 0 }} />
    </Box>
  );
}
