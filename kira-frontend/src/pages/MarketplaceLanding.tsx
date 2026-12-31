// MAKUTANONI_RESPONSIVE_GUIDES_V1
// MAKUTANONI_COMMERCIAL_HOMEPAGE_V2
// MAKUTANONI_COMMERCIAL_IDENTITY_V1
import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "urql";
import {
  Box, Button, Card, CardContent, CircularProgress, Container,
  Stack, Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import { CATEGORIES_QUERY } from "../graphql/listing_manage.ts";
import { useHomepageCategoryImages } from "../hooks/useHomepageCategoryImages";
import AdBanner from "../components/AdBanner";
import UnifiedMarketHero from "../components/UnifiedMarketHero";
import MarketCategoryTiles from "../components/MarketCategoryTiles";
import MakutanoniProductCard from "../components/MakutanoniProductCard";
import { listingSpecs, type ListingAttribute } from "../utils/listingDisplay";
// MAKUTANONI_UNUSED_CARD_IMPORTS_FIX_V1
import { getLatestPosts } from "../blog/helpers";

const GOLD = "#171717";
const INK = "#171717";
const MUTED = "#666666";
const BORDER = "#E4E4E4";

// MAKUTANONI_DYNAMIC_INVENTORY_V1
const LANDING_LISTINGS_QUERY = `
  query HomepageInventory($filters: ListingsFilterInput) {
    homepageInventory(filters: $filters) {
      featured { ...HomepageCard }
      recent { ...HomepageCard }
      discover { ...HomepageCard }
    }
  }

  fragment HomepageCard on ListingType {
    id title price currency city region isFeatured createdAt
    category { id slug name }
    attributeValues {
      value
      attribute { key label }
    }
    images { thumbnailUrl imageUrl isCover sortOrder }
  }
`;

type Category = {
  id: string;
  name: string;
  slug: string;
  representativeImageUrl?: string | null;
};
type ListingImage = {
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  isCover?: boolean | null;
  sortOrder?: number | null;
};
type Listing = {
  id: string;
  title: string;
  price?: string | number | null;
  currency?: string | null;
  city?: string | null;
  region?: string | null;
  isFeatured?: boolean | null;
  createdAt?: string | null;
  category?: Category | null;
  attributeValues?: ListingAttribute[] | null;
  images?: ListingImage[] | null;
};

function resolveMediaUrl(raw?: string | null): string {
  const url = (raw || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const env = import.meta.env;
  const explicit = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || env.VITE_API_BASE_URL || "").trim();
  const graphql = String(env.VITE_GRAPHQL_URL || "").trim();
  const derived = graphql.replace(/\/graphql\/?$/i, "");
  const base = explicit || (/^https?:\/\//i.test(derived) ? derived : "");
  let path = url.startsWith("/") ? url : `/${url}`;
  if (!/^\/(media|uploads|static)\//.test(path)) path = `/media${path}`;
  return base ? `${base.replace(/\/+$/, "")}${path}` : path;
}

function listingImage(images?: ListingImage[] | null): string {
  const sorted = [...(images || [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const cover = sorted.find((img) => img.isCover && (img.imageUrl || img.thumbnailUrl));
  const any = sorted.find((img) => img.imageUrl || img.thumbnailUrl);
  return resolveMediaUrl(cover?.imageUrl || cover?.thumbnailUrl || any?.imageUrl || any?.thumbnailUrl);
}

function priceLabel(value?: string | number | null, currency = "USD"): string {
  if (value == null) return "Price on request";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "code", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(number);
  } catch {
    return `${currency} ${number.toLocaleString()}`;
  }
}

const sectionHeading = { fontWeight: 650, letterSpacing: "-0.025em", color: INK, fontSize: { xs: 19, md: 24 } };

export default function MarketplaceLanding() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  // MAKUTANONI_HOMEPAGE_CATEGORY_FILTER_V1
  const [selectedCategory, setSelectedCategory] = useState("");
  const categoryFilter = selectedCategory
    ? { categorySlug: selectedCategory }
    : {};
  const [{ data: categoriesData, fetching: categoriesLoading }] = useQuery({ query: CATEGORIES_QUERY });
  // MAKUTANONI_FEATURED_DISPLAY_ONLY_V1
  const [{ data: inventoryData, fetching: featuredLoading, error: listingsError }, refreshInventory] = useQuery({
    query: LANDING_LISTINGS_QUERY,
    variables: { filters: categoryFilter },
    requestPolicy: "network-only",
  });

  // MAKUTANONI_HOME_REFRESH_V1
  useEffect(() => {
    function refreshHome() {
      setSearch("");
      if (selectedCategory) {
        setSelectedCategory("");
      } else {
        refreshInventory({ requestPolicy: "network-only" });
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    window.addEventListener("makutanoni:home-refresh", refreshHome);
    return () => window.removeEventListener("makutanoni:home-refresh", refreshHome);
  }, [selectedCategory, refreshInventory]);

  const categories: Category[] = categoriesData?.categories ?? [];
  const featured: Listing[] = inventoryData?.homepageInventory?.featured ?? [];
  const recent: Listing[] = inventoryData?.homepageInventory?.recent ?? [];
  const discoverListings: Listing[] = inventoryData?.homepageInventory?.discover ?? [];

  // MAKUTANONI_HOMEPAGE_IMAGE_ROTATION_V1
  const categoryImages = useHomepageCategoryImages(
    categories,
    resolveMediaUrl
  );

  const posts = useMemo(() => getLatestPosts(4), []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = search.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : "/marketplace");
  }

  return (
    <Box sx={{ bgcolor: "#FFFFFF", color: INK, pb: 5 }}>
      <UnifiedMarketHero
        title="Discover assets. Unlock opportunities."
        subtitle="Explore vehicles, machinery, mining assets and commercial opportunities."
        query={search}
        onQueryChange={setSearch}
        onSearch={submitSearch}
        imageUrls={["/marketplace/hero/hero-desktop.webp"]}
      />

      <Container maxWidth="lg" sx={{ pt: { xs: 2, md: 3 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <Box><Typography sx={sectionHeading}>Explore Categories</Typography></Box>
          <Button endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/marketplace")} sx={{ alignSelf: "flex-start", color: GOLD, fontWeight: 800 }}>View all</Button>
        </Stack>
        {categoriesLoading && !categories.length ? <CircularProgress size={26} /> : categories.length ? (
          <MarketCategoryTiles
              categories={categories}
              categoryImages={categoryImages}
              selectedCategory={selectedCategory}
              onSelectCategory={(slug) => {
          // MAKUTANONI_CATEGORY_SCROLL_V1
          (setSelectedCategory)(slug);

          requestAnimationFrame(() => {
            document.getElementById("market-category-results")
              ?.scrollIntoView({
                behavior: window.matchMedia(
                  "(prefers-reduced-motion: reduce)"
                ).matches ? "instant" : "smooth",
                block: "start",
              });
          });
        }}
            />
        ) : <Typography sx={{ color: MUTED }}>Categories will appear here when available.</Typography>}
      </Container>

      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography id="market-category-results" style={{scrollMarginTop: 100}} sx={{ ...sectionHeading, fontSize: { xs: 19, sm: 24 } }}>Featured Listings</Typography>
          </Box>
          <Button endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/marketplace")}
            sx={{ ml: "auto", flexShrink: 0, color: GOLD, fontWeight: 800, fontSize: { xs: 12, sm: 14 }, whiteSpace: "nowrap", px: { xs: 0.5, sm: 1 } }}>
            View all
          </Button>
        </Stack>
        {featuredLoading && !featured.length ? <CircularProgress size={26} /> : featured.length ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: { xs: 1.25, md: 2 } }}>
            {/* MAKUTANONI_PREMIUM_CARDS_CONNECTED_V1 */}
            {featured.slice(0, 8).map((listing) => (
              <Fragment key={listing.id}>
                <MakutanoniProductCard
                key={listing.id}
                title={listing.title}
                price={priceLabel(listing.price, listing.currency || "USD")}
                location={[listing.city, listing.region].filter(Boolean).join(", ")}
                category={listing.category?.name}
                  specs={listingSpecs(listing.attributeValues ?? [])}
                image={listingImage(listing.images)}
                featured
                onClick={() => navigate(`/listing/${listing.id}`)}
              />
                
              </Fragment>
            ))}
          </Box>
        ) : <Box sx={{ bgcolor: "white", border: `1px solid ${BORDER}`, borderRadius: "10px", p: 4 }}><Typography sx={{ color: MUTED }}>{listingsError ? "Listings are temporarily unavailable. Please try again shortly." : "No listings are available yet. Explore the marketplace or check back soon."}</Typography><Button sx={{ mt: 2 }} onClick={() => navigate("/marketplace")}>Explore marketplace</Button></Box>}
      </Container>

      {/* MAKUTANONI_STABLE_HOME_ADS_V1 */}
      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Box sx={{ width: "100%", minWidth: 0 }}>
          <AdBanner />
        </Box>
      </Container>

      


      {/* MAKUTANONI_RECENT_BELOW_DEALER_V1 */}
      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ ...sectionHeading, fontSize: { xs: 19, sm: 24 } }}>
              {selectedCategory
                ? `${categories.find((c) => c.slug === selectedCategory)?.name || "Category"} Listings`
                : "Recently Added"}
            </Typography>
            <Typography sx={{ color: MUTED, fontSize: 13, mt: 0.5 }}>
              Explore the latest marketplace listings
            </Typography>
          </Box>
          <Button
            endIcon={<ArrowForwardRoundedIcon />}
            onClick={() => navigate("/marketplace")}
            sx={{ ml: "auto", flexShrink: 0, color: GOLD, fontWeight: 800, fontSize: { xs: 12, sm: 14 }, whiteSpace: "nowrap", px: { xs: 0.5, sm: 1 } }}
          >
            View all
          </Button>
        </Stack>

        {featuredLoading && !recent.length ? (
          <CircularProgress size={26} />
        ) : recent.length ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                md: "repeat(4, minmax(0, 1fr))",
              },
              gap: { xs: 1.25, md: 2 },
            }}
          >
            {recent.slice(0, 8).map((listing) => (
              <MakutanoniProductCard
                key={listing.id}
                title={listing.title}
                price={priceLabel(listing.price, listing.currency || "USD")}
                location={[listing.city, listing.region].filter(Boolean).join(", ")}
                category={listing.category?.name}
                  specs={listingSpecs(listing.attributeValues ?? [])}
                image={listingImage(listing.images)}
                onClick={() => navigate(`/listing/${listing.id}`)}
              />
            ))}
          </Box>
        ) : (
          <Box sx={{ p: 3, bgcolor: "white", borderRadius: "10px" }}>
            <Typography sx={{ color: MUTED }}>
              {listingsError
                ? "Listings are temporarily unavailable."
                : "No listings available in this category yet."}
            </Typography>
          </Box>
        )}
      </Container>

      {discoverListings.length > 0 && (
        <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Typography sx={sectionHeading}>
              Discover More Listings
            </Typography>
            <Button
              onClick={() => navigate("/marketplace")}
              endIcon={<ArrowForwardRoundedIcon />}
              sx={{ color: GOLD, fontWeight: 800 }}
            >
              View all
            </Button>
          </Stack>

          <Box
            sx={{
              display: "flex",
              gap: 1.5,
              overflowX: "auto",
              scrollSnapType: "x mandatory",
              pb: 2,
              scrollbarWidth: "thin",
            }}
          >
            {discoverListings.map((listing) => (
              <Box
                key={listing.id}
                sx={{
                  flex: {
                    xs: "0 0 47%",
                    sm: "0 0 30%",
                    md: "0 0 24%",
                  },
                  minWidth: 0,
                  scrollSnapAlign: "start",
                }}
              >
                <MakutanoniProductCard
                  title={listing.title}
                  price={priceLabel(listing.price, listing.currency || "USD")}
                  location={[listing.city, listing.region].filter(Boolean).join(", ")}
                  category={listing.category?.name}
                  specs={listingSpecs(listing.attributeValues)}
                  image={listingImage(listing.images)}
                  featured={Boolean(listing.isFeatured)}
                  onClick={() => navigate(`/listing/${listing.id}`)}
                />
              </Box>
            ))}
          </Box>
        </Container>
      )}

      {/* MAKUTANONI_DISCOVERY_CTA_V1 */}
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Stack alignItems="center" spacing={1.5}>
          <Typography
            sx={{
              color: MUTED,
              fontSize: 14,
              textAlign: "center",
            }}
          >
            Find more assets from across the marketplace.
          </Typography>

          <Button
            variant="outlined"
            endIcon={<ArrowForwardRoundedIcon />}
            onClick={() => navigate("/marketplace")}
            sx={{
              color: INK,
              borderColor: BORDER,
              borderRadius: "8px",
              px: 4,
              py: 1.5,
              fontWeight: 700,
              "&:hover": {
                borderColor: INK,
                bgcolor: "#F7F7F7",
              },
            }}
          >
            Explore all listings
          </Button>
        </Stack>
      </Container>

      {/* MAKUTANONI_COMMERCIAL_OPPORTUNITIES_V1 */}
      <Container maxWidth="lg" sx={{ pb: { xs: 3, md: 5 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "1fr 1fr",
            },
            overflow: "hidden",
            borderRadius: "12px",
            bgcolor: "#171717",
            color: "#FFFFFF",
          }}
        >
          <Box
            component="img"
            src="/images/opportunities/mining.jpg"
            alt="Mining and mineral exploration landscape"
            loading="lazy"
            sx={{
              display: "block",
              width: "100%",
              height: "100%",
              minHeight: { xs: 200, md: 320 },
              maxHeight: { xs: 240, md: "none" },
              objectFit: "cover",
            }}
          />

          <Stack
            justifyContent="center"
            spacing={2}
            sx={{ p: { xs: 3, md: 5 } }}
          >
            <Typography
              sx={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.16em",
                color: "#D4D4D4",
              }}
            >
              MAKUTANONI OPPORTUNITIES
            </Typography>

            <Typography
              component="h2"
              sx={{
                fontSize: { xs: 28, md: 38 },
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 1.15,
                color: "#FFFFFF",
              }}
            >
              Beyond the marketplace.
            </Typography>

            <Typography
              sx={{
                color: "#D4D4D4",
                fontSize: { xs: 14, md: 16 },
                lineHeight: 1.7,
              }}
            >
              Discover mining, industrial, agricultural,
              energy and commercial opportunities through
              a professionally managed introduction process.
            </Typography>

            <Button
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => navigate("/opportunities")}
              sx={{
                alignSelf: "flex-start",
                bgcolor: "#FFFFFF",
                color: "#171717",
                px: 2.5,
                py: 1.25,
                fontWeight: 700,
                "&:hover": { bgcolor: "#E8E8E8" },
              }}
            >
              Explore opportunities
            </Button>

            <Typography
              sx={{
                fontSize: 11,
                color: "#BDBDBD",
                lineHeight: 1.5,
              }}
            >
              Project information is subject to independent
              verification.
            </Typography>
          </Stack>
        </Box>
      </Container>

      {/* MAKUTANONI_SELLER_INVITATION_V2 */}
      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Box sx={{ borderRadius: "12px", p: { xs: 3, md: 5 }, bgcolor: "#171717", color: "white" }}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ md: "center" }} spacing={3}>
            <Box sx={{ maxWidth: 650 }}><StorefrontRoundedIcon sx={{ color: "#e5e5e5", fontSize: 36, mb: 1 }} /><Typography sx={{ fontSize: { xs: 27, md: 36 }, fontWeight: 900, lineHeight: 1.2 }}>Your assets. Your next customer.</Typography><Typography sx={{ color: "rgba(255,255,255,.8)", mt: 1.5, lineHeight: 1.7 }}>Join Makutanoni, create your seller profile, and showcase your listings to interested buyers.</Typography></Box>
            <Button variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/register")} sx={{ bgcolor: "#FFFFFF", color: "#171717", px: 3, py: 1.5, whiteSpace: "nowrap", fontWeight: 700, "&:hover": { bgcolor: "#E8E8E8" } }}>Start selling today</Button>
          </Stack>
        </Box>
      </Container>

      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Box sx={{ textAlign: "center", mb: 4 }}><Typography sx={sectionHeading}>How it works</Typography></Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: 1.5 }}>
          {[
            { n: "01", title: "Search", body: "Find what you need." },
            { n: "02", title: "Explore", body: "View detailed listings." },
            { n: "03", title: "Contact", body: "Get in touch with sellers." },
            { n: "04", title: "Make a deal", body: "Agree directly with the seller." },
          ].map((step) => <Card key={step.n} sx={{ border: `1px solid ${BORDER}`, borderRadius: "10px", boxShadow: "none" }}><CardContent sx={{ p: 2 }}><Typography sx={{ color: GOLD, fontWeight: 900, fontSize: 19 }}>{step.n}</Typography><Typography sx={{ fontWeight: 800, color: INK, mt: 0.7, fontSize: 15 }}>{step.title}</Typography><Typography sx={{ color: MUTED, mt: 0.5, fontSize: 12, lineHeight: 1.5 }}>{step.body}</Typography></CardContent></Card>)}
        </Box>
      </Container>

      {posts.length > 0 && <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Typography sx={sectionHeading}>Guides &amp; Insights</Typography><Button onClick={() => navigate("/blog")} endIcon={<ArrowForwardRoundedIcon />} sx={{ color: GOLD, fontWeight: 800 }}>Read more</Button></Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))" }, gap: { xs: 1.25, md: 2.5 } }}>
          {posts.map((post, index) => <Card key={post.slug} component="button" onClick={() => navigate(`/blog/${post.slug}`)} sx={{ display: { xs: "block", md: index < 3 ? "block" : "none" }, textAlign: "left", width: "100%", p: 0, font: "inherit", cursor: "pointer", border: `1px solid ${BORDER}`, borderRadius: "10px", overflow: "hidden" }}>
            {post.coverImage && <Box component="img" src={post.coverImage} alt="" loading="lazy" sx={{ width: "100%", height: { xs: 105, md: 155 }, objectFit: "cover" }} />}
            <CardContent sx={{ p: 2.5 }}><Typography sx={{ color: GOLD, fontSize: 12, fontWeight: 800 }}>{post.category}</Typography><Typography sx={{ color: INK, fontWeight: 800, mt: 0.7 }}>{post.title}</Typography><Typography sx={{ color: MUTED, fontSize: 13, mt: 1, lineHeight: 1.6 }}>{post.excerpt}</Typography></CardContent>
          </Card>)}
        </Box>
      </Container>}

      <Container maxWidth="lg" sx={{ pt: { xs: 2.5, md: 3 } }}><AdBanner /></Container>
    </Box>
  );
}
