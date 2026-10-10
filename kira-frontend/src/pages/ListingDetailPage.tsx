// src/pages/ListingDetailPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "urql";

import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  CardContent,
  Chip,
  Container,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import FavoriteRoundedIcon from "@mui/icons-material/FavoriteRounded";
import LocalPhoneRoundedIcon from "@mui/icons-material/LocalPhoneRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import RoomRoundedIcon from "@mui/icons-material/RoomRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import ChatRoundedIcon from "@mui/icons-material/ChatRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

import SurfaceCard from "../components/SurfaceCard";
import InquiryDrawer from "../components/InquiryDrawer";
import AdBanner from "../components/AdBanner";

// ✅ GA4 tracking helper
import { trackEvent } from "../analytics/ga";

const PLACEHOLDER = "/placeholder-car.png";

const LISTING_BY_ID_Q = /* GraphQL */ `
  query Listing($listingId: ID!) {
    listing(listingId: $listingId) {
      id
      title
      slug
      description
      price
      currency
      city
      region
      country
      status
      isFeatured
      createdAt
      isFavorited
      viewsCount

      dealer {
        dealershipName
        phone
        whatsapp
        city
        region
        country
      }

      images {
        id
        isCover
        sortOrder
        imageUrl
        thumbnailUrl
      }

      attributeValues {
        id
        value
        attribute {
          id
          key
          label
        }
      }
    }
  }
`;

const LISTING_BY_SLUG_Q = /* GraphQL */ `
  query ListingBySlug($slug: String!) {
    listingBySlug(slug: $slug) {
      id
      title
      slug
      description
      price
      currency
      city
      region
      country
      status
      isFeatured
      createdAt
      isFavorited
      viewsCount

      dealer {
        dealershipName
        phone
        whatsapp
        city
        region
        country
      }

      images {
        id
        isCover
        sortOrder
        imageUrl
        thumbnailUrl
      }

      attributeValues {
        id
        value
        attribute {
          id
          key
          label
        }
      }
    }
  }
`;

const INC_LISTING_VIEW_M = /* GraphQL */ `
  mutation IncListingView($listingId: ID!) {
    incrementListingView(listingId: $listingId)
  }
`;

type ListingImage = {
  id?: string | number | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  isCover?: boolean | null;
  sortOrder?: number | null;
};

type Listing = {
  id: string;
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  price?: number | null;
  currency?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  createdAt?: string | null;
  isFavorited?: boolean | null;
  viewsCount?: number | null;
  dealer?: {
    dealershipName?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    city?: string | null;
    region?: string | null;
    country?: string | null;
  } | null;
  images?: ListingImage[] | null;
};

type ByIdData = { listing?: Listing | null };
type BySlugData = { listingBySlug?: Listing | null };
type ByIdVars = { listingId: string };
type BySlugVars = { slug: string };

function safeText(v?: string | null) {
  const s = (v ?? "").trim();
  return s ? s : "";
}

function fmtMoney(value?: number | null, currency?: string | null) {
  if (value == null || Number.isNaN(Number(value))) return "";
  const cur = currency || "USD";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: cur }).format(value);
  } catch {
    return `${cur} ${value}`;
  }
}

function fmtCount(n: unknown) {
  const v = Number(n ?? 0);
  if (!Number.isFinite(v)) return "0";
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(v);
}

function fmtDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function resolveMediaUrl(raw?: string | null) {
  const url = (raw || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;

  const env = (import.meta as any).env || {};
  const baseExplicit = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || "").trim();
  const gql = String(env.VITE_GRAPHQL_URL || "").trim();
  const derivedBase = gql ? gql.replace(/\/graphql\/?$/i, "") : "";
  const base = baseExplicit || (derivedBase && /^https?:\/\//i.test(derivedBase) ? derivedBase : "");

  let path = url.startsWith("/") ? url : `/${url}`;
  const alreadyHasPrefix = path.startsWith("/media/") || path.startsWith("/static/") || path.startsWith("/uploads/");
  if (!alreadyHasPrefix) path = `/media${path}`;

  if (!base) return path;
  return `${base.replace(/\/+$/, "")}${path}`;
}

type GalleryImage = {
  id: string;
  fullUrl: string;
  thumbUrl: string;
  isCover: boolean;
  sortOrder: number;
};

function buildGallery(images?: ListingImage[] | null): GalleryImage[] {
  const imgs = Array.isArray(images) ? images : [];
  const built = imgs
    .map((im, idx): GalleryImage => {
      const fullRaw = safeText(im?.imageUrl) || safeText(im?.thumbnailUrl);
      const thumbRaw = safeText(im?.thumbnailUrl) || safeText(im?.imageUrl);

      const fullUrl = resolveMediaUrl(fullRaw) || PLACEHOLDER;
      const thumbUrl = resolveMediaUrl(thumbRaw) || fullUrl;

      return {
        id: String(im?.id ?? `img-${idx}`),
        fullUrl,
        thumbUrl,
        isCover: Boolean(im?.isCover),
        sortOrder: Number.isFinite(Number(im?.sortOrder)) ? Number(im?.sortOrder) : idx,
      };
    })
    .filter((x) => Boolean(x.fullUrl));

  built.sort((a, b) => {
    if (a.isCover && !b.isCover) return -1;
    if (!a.isCover && b.isCover) return 1;
    return a.sortOrder - b.sortOrder;
  });

  return built;
}

function normalizePhoneForWhatsApp(raw: string) {
  return raw.replace(/[^\d]/g, "");
}

export default function ListingDetailPage() {
  const nav = useNavigate();
  const { id } = useParams<{ id: string }>();
  const param = (id ?? "").trim();

  const [inquiryOpen, setInquiryOpen] = useState(false);

  const [{ data: byIdData, fetching: byIdFetching, error: byIdError }, refetchById] = useQuery<ByIdData, ByIdVars>({
    query: LISTING_BY_ID_Q,
    variables: { listingId: param },
    pause: !param,
    requestPolicy: "cache-and-network",
  });

  const [{ data: bySlugData, fetching: bySlugFetching, error: bySlugError }, refetchBySlug] = useQuery<
    BySlugData,
    BySlugVars
  >({
    query: LISTING_BY_SLUG_Q,
    variables: { slug: param },
    pause: !param,
    requestPolicy: "cache-and-network",
  });

  const [, incView] = useMutation(INC_LISTING_VIEW_M);
  const viewCountedRef = useRef<string | null>(null);

  const listing = byIdData?.listing ?? bySlugData?.listingBySlug ?? null;

  useEffect(() => {
    const listingId = listing?.id;
    if (!listingId) return;

    // prevent double-counting (StrictMode / re-renders)
    if (viewCountedRef.current === listingId) return;
    viewCountedRef.current = listingId;

    incView({ listingId }).catch(() => {});
  }, [listing?.id, incView]);

  const loading = Boolean(param) && (byIdFetching || bySlugFetching) && !listing;
  const error = (byIdError || bySlugError) ?? null;

  const gallery = useMemo(() => buildGallery(listing?.images ?? null), [listing?.images]);
  const [activeIndex, setActiveIndex] = useState(0);
  const thumbsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setActiveIndex(0), [listing?.id]);
  useEffect(() => {
    if (!gallery.length) return;
    const coverIndex = gallery.findIndex((g) => g.isCover);
    setActiveIndex(coverIndex >= 0 ? coverIndex : 0);
  }, [gallery]);

  const active = gallery[activeIndex];
  const activeUrl = active?.fullUrl || PLACEHOLDER;

  const dealer = listing?.dealer ?? null;
  const title = listing?.title || "Listing";
  const location = [listing?.city, listing?.region, listing?.country].filter(Boolean).join(", ");
  const posted = fmtDate(listing?.createdAt);
  const price = fmtMoney(listing?.price ?? null, listing?.currency ?? null);

  const phone = safeText(dealer?.phone);
  const wa = safeText(dealer?.whatsapp);
  const waDigits = wa ? normalizePhoneForWhatsApp(wa) : "";

  const views = Number(listing?.viewsCount ?? 0);

  function centerThumb(idx: number) {
    const el = thumbsRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }

  function setActive(idx: number) {
    setActiveIndex(idx);
    centerThumb(idx);
  }

  function prev() {
    if (!gallery.length) return;
    setActive((activeIndex - 1 + gallery.length) % gallery.length);
  }

  function next() {
    if (!gallery.length) return;
    setActive((activeIndex + 1) % gallery.length);
  }

  // ✅ contact tracking helper (NO PII)
  function trackContact(method: "phone" | "whatsapp" | "form") {
    if (!listing?.id) return;
    trackEvent("contact_seller", {
      method,
      listing_id: String(listing.id),
      listing_slug: String(listing.slug || ""),
      is_featured: Boolean(listing.isFeatured),
      currency: String(listing.currency || ""),
    });
  }

  // ✅ favorite tracking helper
  function trackFavorite() {
    if (!listing?.id) return;
    trackEvent("add_to_favorites", {
      listing_id: String(listing.id),
      listing_slug: String(listing.slug || ""),
      is_featured: Boolean(listing.isFeatured),
      currency: String(listing.currency || ""),
    });
  }

  if (!param) {
    return (
      <Box sx={{ maxWidth: 900, mx: "auto", p: { xs: 2, md: 4 } }}>
        <Alert severity="warning">Missing listing identifier in the URL.</Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ bgcolor: "#F7F7F7", minHeight: "100vh", color: "#171717" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
          <Skeleton variant="text" width="60%" height={42} />
          <Skeleton variant="rectangular" height={420} sx={{ borderRadius: 3, mt: 2 }} />
        </Container>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ maxWidth: 900, mx: "auto", p: { xs: 2, md: 4 } }}>
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <Button onClick={() => nav(-1)} startIcon={<ArrowBackRoundedIcon />}>
            Back
          </Button>
        </Stack>
        <Alert severity="error">{error.message}</Alert>
        <Button
          sx={{ mt: 2 }}
          variant="outlined"
          onClick={() => {
            refetchById({ requestPolicy: "network-only" });
            refetchBySlug({ requestPolicy: "network-only" });
          }}
        >
          Retry
        </Button>
      </Box>
    );
  }

  if (!listing) {
    return (
      <Box sx={{ maxWidth: 900, mx: "auto", p: { xs: 2, md: 4 } }}>
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <Button onClick={() => nav(-1)} startIcon={<ArrowBackRoundedIcon />}>
            Back
          </Button>
        </Stack>
        <Alert severity="info">Listing not found.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: "#F7F7F7", color: "#171717", minHeight: "100vh" }}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
        {/* Header */}
        <Stack spacing={1} sx={{ mb: 2.5 }}>
          <Breadcrumbs
            aria-label="breadcrumb"
            separator="/"
            sx={{
              fontSize: { xs: 13, sm: 14 },
              color: "rgba(23,23,23,.72)",
              "& .MuiBreadcrumbs-separator": { color: "rgba(23,23,23,.35)" },
            }}
          >
            <RouterLink to="/listings" style={{ color: "#171717", textDecoration: "none" }}>
              Listings
            </RouterLink>
            <span style={{ color: "rgba(23,23,23,.8)" }}>{title}</span>
          </Breadcrumbs>

          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ gap: 1 }}>
            <Button
              onClick={() => nav(-1)}
              startIcon={<ArrowBackRoundedIcon />}
              sx={{ color: "rgba(23,23,23,.9)" }}
            >
              Back
            </Button>

            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: "wrap" }} useFlexGap>
              {listing.isFeatured ? (
                <Chip
                  size="small"
                  icon={<LocalFireDepartmentRoundedIcon fontSize="small" />}
                  label="Featured"
                  variant="outlined"
                  sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                />
              ) : null}

              <Chip
                size="small"
                icon={<VisibilityRoundedIcon fontSize="small" />}
                label={`${fmtCount(views)} views`}
                variant="outlined"
                sx={{ color: "#171717", borderColor: "#D9D9D9" }}
              />

              {listing.status ? (
                <Chip
                  size="small"
                  label={listing.status}
                  variant="outlined"
                  sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                />
              ) : null}
            </Stack>
          </Stack>
        </Stack>

        {/* Layout */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.15fr) minmax(0, 0.85fr)" },
            gap: { xs: 2.25, md: 3 },
            alignItems: "start",
          }}
        >
          {/* LEFT */}
          <Box sx={{ minWidth: 0 }}>
            <SurfaceCard sx={{ overflow: "hidden" }}>
              <Box
                sx={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: { xs: "4 / 3", md: "16 / 10" },
                  maxHeight: { xs: 420, md: 540 },
                  bgcolor: "#F1F1F1",
                }}
              >
                <Box
                  component="img"
                  src={activeUrl}
                  alt={title}
                  onError={(e: any) => (e.currentTarget.src = PLACEHOLDER)}
                  sx={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    objectPosition: "center",
                    display: "block",
                    p: { xs: 0.75, md: 1.25 },
                    transition: "transform .25s ease",
                    "&:hover": { transform: "scale(1.01)" },
                  }}
                />

                <Box
                  sx={{
                    position: "absolute",
                    right: 12,
                    top: 12,
                    px: 1,
                    py: 0.45,
                    borderRadius: 999,
                    display: "inline-flex",
                    gap: 0.6,
                    alignItems: "center",
                    bgcolor: "rgba(0,0,0,.45)",
                    border: "1px solid rgba(255,255,255,.18)",
                    color: "#171717",
                    fontWeight: 900,
                    fontSize: 12.5,
                    backdropFilter: "blur(10px)",
                  }}
                  title="Views"
                >
                  <VisibilityRoundedIcon sx={{ fontSize: 16, opacity: 0.95 }} />
                  {fmtCount(views)}
                </Box>

                {gallery.length > 1 ? (
                  <>
                    <IconButton
                      onClick={prev}
                      sx={{
                        position: "absolute",
                        left: 10,
                        top: "50%",
                        transform: "translateY(-50%)",
                        bgcolor: "rgba(0,0,0,.35)",
                        color: "white",
                        "&:hover": { bgcolor: "rgba(0,0,0,.55)" },
                      }}
                    >
                      <ChevronLeftRoundedIcon />
                    </IconButton>

                    <IconButton
                      onClick={next}
                      sx={{
                        position: "absolute",
                        right: 10,
                        top: "50%",
                        transform: "translateY(-50%)",
                        bgcolor: "rgba(0,0,0,.35)",
                        color: "white",
                        "&:hover": { bgcolor: "rgba(0,0,0,.55)" },
                      }}
                    >
                      <ChevronRightRoundedIcon />
                    </IconButton>
                  </>
                ) : null}

                <Box
                  sx={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    p: 1.2,
                    background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,.75) 100%)",
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {location ? `📍 ${location}` : ""}
                    </Typography>
                    {gallery.length ? (
                      <Typography variant="body2" sx={{ opacity: 0.8 }}>
                        {activeIndex + 1}/{gallery.length}
                      </Typography>
                    ) : null}
                  </Stack>
                </Box>
              </Box>
            </SurfaceCard>

            {/* Thumbs */}
            <Stack
              ref={thumbsRef}
              direction="row"
              spacing={1}
              sx={{
                mt: 1.25,
                overflowX: "auto",
                pb: 0.5,
                "&::-webkit-scrollbar": { height: 8 },
                "&::-webkit-scrollbar-thumb": { backgroundColor: "rgba(244,246,248,0.18)", borderRadius: 999 },
              }}
            >
              {(gallery.length
                ? gallery
                : [{ id: "ph", fullUrl: PLACEHOLDER, thumbUrl: PLACEHOLDER, isCover: true, sortOrder: 0 }]
              )
                .slice(0, 40)
                .map((im, i) => {
                  const activeThumb = i === activeIndex;
                  return (
                    <Box
                      key={im.id}
                      component="img"
                      src={im.thumbUrl || im.fullUrl || PLACEHOLDER}
                      alt={`thumb-${i + 1}`}
                      onClick={() => setActive(i)}
                      onError={(e: any) => (e.currentTarget.src = PLACEHOLDER)}
                      sx={{
                        width: 74,
                        height: 74,
                        objectFit: "cover",
                        borderRadius: 2,
                        cursor: "pointer",
                        flex: "0 0 auto",
                        border: activeThumb ? "2px solid #171717" : "1px solid #D9D9D9",
                        opacity: activeThumb ? 1 : 0.86,
                      }}
                    />
                  );
                })}
            </Stack>

            {/* Mobile actions */}
            <SurfaceCard sx={{ mt: 2, display: { xs: "block", md: "none" } }}>
              <CardContent sx={{ p: 2.25 }}>
                <Stack spacing={1.25}>
                  {price ? (
                    <Typography variant="h5" sx={{ fontWeight: 900, color: "#171717" }}>
                      {price}
                    </Typography>
                  ) : null}

                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }} useFlexGap>
                    <Chip
                      size="small"
                      label={`Listing #${listing.id}`}
                      variant="outlined"
                      sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                    />
                    <Chip
                      size="small"
                      icon={<VisibilityRoundedIcon fontSize="small" />}
                      label={`${fmtCount(views)} views`}
                      variant="outlined"
                      sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                    />
                    {posted ? (
                      <Chip
                        size="small"
                        label={`Posted ${posted}`}
                        variant="outlined"
                        sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                      />
                    ) : null}
                  </Stack>

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                    <Button
                      variant="contained"
                      size="large"
                      fullWidth
                      startIcon={<LocalPhoneRoundedIcon />}
                      disabled={!phone}
                      onClick={() => {
                        if (!phone) return;
                        trackContact("phone");
                        window.location.href = `tel:${phone}`;
                      }}
                      sx={{
                        py: 1.15,
                        fontWeight: 900,
                        background: "#171717",
                        color: "#FFFFFF",
                      }}
                    >
                      Call
                    </Button>

                    <Button
                      variant="outlined"
                      size="large"
                      fullWidth
                      startIcon={<WhatsAppIcon />}
                      disabled={!waDigits}
                      onClick={() => {
                        if (!waDigits) return;
                        trackContact("whatsapp");
                        window.open(`https://wa.me/${waDigits}`, "_blank", "noopener,noreferrer");
                      }}
                      sx={{
                        py: 1.15,
                        fontWeight: 900,
                        color: "#171717",
                        borderColor: "#C8C8C8",
                      }}
                    >
                      WhatsApp
                    </Button>
                  </Stack>

                  <Button
                    variant="outlined"
                    size="large"
                    fullWidth
                    startIcon={<ChatRoundedIcon />}
                    onClick={() => {
                      trackContact("form");
                      setInquiryOpen(true);
                    }}
                    sx={{
                      py: 1.15,
                      fontWeight: 900,
                      color: "#171717",
                      borderColor: "#C8C8C8",
                    }}
                  >
                    Message Seller
                  </Button>
                </Stack>
              </CardContent>
            </SurfaceCard>
          </Box>

          {/* RIGHT */}
          <Box sx={{ minWidth: 0 }}>
            <SurfaceCard
              sx={{
                border: "1px solid #E4E4E4",
                background: "#FFFFFF",
                boxShadow: "0 12px 35px rgba(0,0,0,.06)",
                width: "100%",
                position: { xs: "static", md: "sticky" },
                top: { md: 18 },
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ gap: 1.5 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="overline" sx={{ letterSpacing: 2, color: "#737373" }}>
                      Makutanoni Marketplace
                    </Typography>

                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 900,
                        lineHeight: 1.15,
                        mt: 0.25,
                        color: "#171717",
                        wordBreak: "break-word",
                      }}
                    >
                      {title}
                    </Typography>

                    {location ? (
                      <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.75 }}>
                        <RoomRoundedIcon fontSize="small" style={{ opacity: 0.85, marginRight: 6, verticalAlign: -3 }} />
                        {location}
                      </Typography>
                    ) : null}
                  </Box>

                  <Tooltip title="Favorite" arrow>
                    <IconButton
                      aria-label="favorite"
                      sx={{ color: "rgba(23,23,23,.72)" }}
                      onClick={trackFavorite}
                    >
                      {listing.isFavorited ? <FavoriteRoundedIcon /> : <FavoriteBorderRoundedIcon />}
                    </IconButton>
                  </Tooltip>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5, flexWrap: "wrap" }} useFlexGap>
                  <Chip
                    size="small"
                    label={`Listing #${listing.id}`}
                    variant="outlined"
                    sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                  />

                  <Chip
                    size="small"
                    icon={<VisibilityRoundedIcon fontSize="small" />}
                    label={`${fmtCount(views)} views`}
                    variant="outlined"
                    sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                  />

                  {posted ? (
                    <Chip
                      size="small"
                      label={`Posted ${posted}`}
                      variant="outlined"
                      sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                    />
                  ) : null}

                  {listing.status ? (
                    <Chip
                      size="small"
                      icon={<VerifiedRoundedIcon fontSize="small" />}
                      label={String(listing.status)}
                      variant="outlined"
                      sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                    />
                  ) : null}

                  {dealer?.dealershipName ? (
                    <Chip
                      size="small"
                      icon={<StorefrontRoundedIcon fontSize="small" />}
                      label={dealer.dealershipName}
                      variant="outlined"
                      sx={{ color: "#171717", borderColor: "#D9D9D9" }}
                    />
                  ) : null}
                </Stack>

                {/* Desktop price + actions */}
                <Box sx={{ display: { xs: "none", md: "block" } }}>
                  {price ? (
                    <Typography variant="h5" sx={{ fontWeight: 900, mt: 2, color: "#171717" }}>
                      {price}
                    </Typography>
                  ) : null}

                  <Divider sx={{ my: 2.25, borderColor: "rgba(245,222,179,.25)" }} />

                  <Stack spacing={1.2}>
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                      <Button
                        variant="contained"
                        size="large"
                        fullWidth
                        startIcon={<LocalPhoneRoundedIcon />}
                        disabled={!phone}
                        onClick={() => {
                          if (!phone) return;
                          trackContact("phone");
                          window.location.href = `tel:${phone}`;
                        }}
                        sx={{
                          py: 1.15,
                          fontWeight: 900,
                          background: "#171717",
                          color: "#FFFFFF",
                        }}
                      >
                        Call
                      </Button>

                      <Button
                        variant="outlined"
                        size="large"
                        fullWidth
                        startIcon={<WhatsAppIcon />}
                        disabled={!waDigits}
                        onClick={() => {
                          if (!waDigits) return;
                          trackContact("whatsapp");
                          window.open(`https://wa.me/${waDigits}`, "_blank", "noopener,noreferrer");
                        }}
                        sx={{
                          py: 1.15,
                          fontWeight: 900,
                          color: "#171717",
                          borderColor: "#C8C8C8",
                        }}
                      >
                        WhatsApp
                      </Button>
                    </Stack>

                    <Button
                      variant="outlined"
                      size="large"
                      fullWidth
                      startIcon={<ChatRoundedIcon />}
                      onClick={() => {
                        trackContact("form");
                        setInquiryOpen(true);
                      }}
                      sx={{
                        py: 1.15,
                        fontWeight: 900,
                        color: "#171717",
                        borderColor: "#C8C8C8",
                      }}
                    >
                      Message Seller
                    </Button>
                  </Stack>

                  <Divider sx={{ my: 2.25, borderColor: "rgba(245,222,179,.25)" }} />
                </Box>

                {/* Description */}
                <Typography
                  sx={{
                    opacity: 0.92,
                    mt: { xs: 1.5, md: 0 },
                    color: "#171717",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {listing.description || "No description provided yet."}
                </Typography>
              </CardContent>
            </SurfaceCard>
          </Box>
        </Box>

        {/* Advertisement below listing details */}
        <Box sx={{ mt: { xs: 3, md: 5 }, mb: 2 }}>
          <AdBanner />
        </Box>

        <InquiryDrawer
          open={inquiryOpen}
          onClose={() => setInquiryOpen(false)}
          listingId={listing.id}
          listingTitle={listing.title || ""}
          dealerPhone={listing.dealer?.phone || null}
          dealerWhatsApp={listing.dealer?.whatsapp || null}
        />
      </Container>
    </Box>
  );
}
