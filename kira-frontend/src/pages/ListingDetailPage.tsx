import SellerListingsCarousel from "../components/SellerListingsCarousel";
import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";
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
  attributeValues?: Array<{
    id?: string | null;
    value?: string | null;
    attribute?: {
      id?: string | null;
      key?: string | null;
      label?: string | null;
    } | null;
  }> | null;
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
    return `${cur} ${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(Number(value))}`;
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
  const location = [listing?.city, listing?.region, listing?.country]
    .map(safeText)
    .filter((part, index, parts) =>
      Boolean(part) &&
      parts.findIndex(p => p.toLowerCase() === part.toLowerCase()) === index
    )
    .join(", ");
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
        <Alert severity="error">{friendlyGraphQLErrorMessage(error.message)}</Alert>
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
            <RouterLink to="/marketplace" style={{ color: "#171717", textDecoration: "none" }}>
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

        {/* MAKUTANONI_COMMERCIAL_DETAIL_V1 */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.2fr) minmax(0, 0.8fr)" },
            gap: { xs: 2, md: 3 },
            alignItems: "start",
          }}
        >
          {/* LEFT */}
          <Box sx={{ minWidth: 0 }}>
            <SurfaceCard sx={{
              overflow: "hidden",
              bgcolor: "#FFFFFF",
              backgroundImage: "none",
              border: "1px solid #E4E4E4",
              borderRadius: "12px",
              boxShadow: "none",
            }}>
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
                  key={activeUrl}
                  src={activeUrl}
                  alt={title}
                  onError={(e: any) => {
                    if (e.currentTarget.getAttribute("src") !== PLACEHOLDER) {
                      e.currentTarget.src = PLACEHOLDER;
                    }
                  }}
                  sx={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    objectPosition: "center",
                    display: "block",
                    p: 0,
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
                    bgcolor: "rgba(0,0,0,.70)",
                    border: "1px solid rgba(255,255,255,.18)",
                    color: "#FFFFFF",
                    fontWeight: 650,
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
                      aria-label="Previous image"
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
                      aria-label="Next image"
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
                    <Typography variant="body2" sx={{ color: "#FFFFFF", fontSize: 12, fontWeight: 500 }}>
                      {location ? `📍 ${location}` : ""}
                    </Typography>
                    {gallery.length ? (
                      <Typography variant="body2" sx={{ color: "#FFFFFF", fontSize: 12, flexShrink: 0 }}>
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
                      alt={`${title} - image ${i + 1}`}
                      loading="lazy"
                      role="button"
                      tabIndex={0}
                      aria-pressed={activeThumb}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setActive(i);
                        }
                      }}
                      onClick={() => setActive(i)}
                      onError={(e: any) => {
                    if (e.currentTarget.getAttribute("src") !== PLACEHOLDER) {
                      e.currentTarget.src = PLACEHOLDER;
                    }
                  }}
                      sx={{
                        width: { xs: 64, sm: 74 },
                        height: { xs: 58, sm: 66 },
                        objectFit: "cover",
                        borderRadius: "8px",
                        cursor: "pointer",
                        flex: "0 0 auto",
                        border: activeThumb ? "2px solid #171717" : "1px solid #D9D9D9",
                        opacity: activeThumb ? 1 : 0.86,
                        "&:focus-visible": {
                          outline: "2px solid #171717",
                          outlineOffset: 2,
                        },
                      }}
                    />
                  );
                })}
            </Stack>

          </Box>

          {/* RIGHT */}
          <Box sx={{ minWidth: 0 }}>
            <SurfaceCard
              sx={{
                border: "1px solid #E4E4E4",
                background: "#FFFFFF",
                backgroundImage: "none",
                borderRadius: "12px",
                boxShadow: "none",
                width: "100%",
                position: "static",
              }}
            >
              <CardContent sx={{ p: { xs: 2, md: 3 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ gap: 1.5 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="h4"
                      component="h1"
                      sx={{
                        fontSize: { xs: 25, md: 32 },
                        letterSpacing: "-0.035em",
                        fontWeight: 700,
                        lineHeight: 1.15,
                        mt: 0.25,
                        color: "#171717",
                        wordBreak: "break-word",
                      }}
                    >
                      {title}
                    </Typography>

                    <Typography sx={{
                      fontSize: { xs: 25, md: 30 },
                      fontWeight: 750,
                      letterSpacing: "-0.025em",
                      color: "#171717",
                      mt: 1,
                    }}>
                      {price || "Price on request"}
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

                {/* Unified responsive contact actions */}
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ my: 2.25, borderColor: "#E4E4E4" }} />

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
                          fontWeight: 650,
                          borderRadius: "10px",
                          background: "#171717",
                          color: "#FFFFFF",
                        }}
                      >
                        Call
                      </Button>

                      <Button
                        variant="contained"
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
                          fontWeight: 650,
                          borderRadius: "10px",
                          color: "#FFFFFF",
                          bgcolor: "#168449",
                          boxShadow: "none",
                          "&:hover": { bgcolor: "#116B3A" },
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
                        fontWeight: 650,
                          borderRadius: "10px",
                        color: "#171717",
                        borderColor: "#C8C8C8",
                      }}
                    >
                      Message Seller
                    </Button>
                  </Stack>

                  <Divider sx={{ my: 2.25, borderColor: "#E4E4E4" }} />
                </Box>

                {/* Asset specifications */}
                {listing.attributeValues?.some(
                  item => safeText(item.value)
                ) ? (
                  <Box sx={{ mb: 3 }}>
                    <Typography component="h2" sx={{
                      fontSize: 17,
                      fontWeight: 650,
                      mb: 1.5,
                    }}>
                      Specifications
                    </Typography>

                    <Box sx={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 1,
                    }}>
                      {listing.attributeValues
                        .filter(item => safeText(item.value))
                        .map((item, index) => (
                          <Box
                            key={item.id || index}
                            sx={{
                              bgcolor: "#F7F7F7",
                              borderRadius: "8px",
                              p: 1.5,
                              minWidth: 0,
                            }}
                          >
                            <Typography sx={{
                              fontSize: 11,
                              color: "#666666",
                              overflowWrap: "anywhere",
                            }}>
                              {item.attribute?.label ||
                               item.attribute?.key ||
                               "Specification"}
                            </Typography>
                            <Typography sx={{
                              fontSize: 14,
                              fontWeight: 600,
                              mt: 0.4,
                              overflowWrap: "anywhere",
                            }}>
                              {item.value}
                            </Typography>
                          </Box>
                        ))}
                    </Box>
                  </Box>
                ) : null}

                {/* Description */}
                <Typography component="h2" sx={{
                  fontSize: 17,
                  fontWeight: 650,
                  mb: 1.25,
                }}>
                  Description
                </Typography>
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

                {dealer?.dealershipName ? (
                  <Box sx={{
                    mt: 3,
                    pt: 2.5,
                    borderTop: "1px solid #E4E4E4",
                  }}>
                    <Typography component="h2" sx={{
                      fontSize: 17,
                      fontWeight: 650,
                      mb: 1.5,
                    }}>
                      Seller information
                    </Typography>

                    <Stack direction="row" spacing={1.5}
                      alignItems="center">
                      <Box sx={{
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        borderRadius: "10px",
                        bgcolor: "#F4F4F4",
                        display: "grid",
                        placeItems: "center",
                      }}>
                        <StorefrontRoundedIcon />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={650}>
                          {dealer.dealershipName}
                        </Typography>
                        <Typography variant="body2"
                          sx={{ color: "#666666" }}>
                          {[dealer.city, dealer.region, dealer.country]
                            .filter(Boolean).join(", ")}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                ) : null}
              </CardContent>
            </SurfaceCard>
          </Box>
        </Box>

        {/* MAKUTANONI_SELLER_CAROUSEL_INTEGRATION_V1 */}
        <SellerListingsCarousel
          key={String(listing.id)}
          listingId={String(listing.id)}
        />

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
