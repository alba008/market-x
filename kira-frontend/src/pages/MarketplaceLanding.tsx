import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "urql";
import {
  Box, Button, Card, CardContent, Chip, CircularProgress, Container,
  Stack, Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import { CATEGORIES_QUERY } from "../graphql/listing_manage.ts";
import AdBanner from "../components/AdBanner";
import UnifiedMarketHero from "../components/UnifiedMarketHero";
import MarketCategoryTiles from "../components/MarketCategoryTiles";
import { getLatestPosts } from "../blog/helpers";

const GOLD = "#171717";
const INK = "#171717";
const MUTED = "#666666";
const BORDER = "#E4E4E4";

const LANDING_LISTINGS_QUERY = `
  query LandingListings($limit: Int!, $offset: Int!, $filters: ListingsFilterInput) {
    listingsPage(pagination: { limit: $limit, offset: $offset }, filters: $filters) {
      totalCount
      results {
        id title price currency city region isFeatured createdAt
        category { id slug name }
        attributeValues {
          value
          attribute { key label }
        }
        images { thumbnailUrl imageUrl isCover sortOrder }
      }
    }
  }
`;

type Category = { id: string; name: string; slug: string };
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
  attributeValues?: {
    value: unknown;
    attribute: { key: string; label: string };
  }[] | null;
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
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(number);
  } catch {
    return `${currency} ${number.toLocaleString()}`;
  }
}

const sectionHeading = { fontWeight: 850, letterSpacing: "-0.035em", color: INK, fontSize: { xs: 23, md: 27 } };

export default function MarketplaceLanding() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [{ data: categoriesData, fetching: categoriesLoading }] = useQuery({ query: CATEGORIES_QUERY });
  const [{ data: featuredData }] = useQuery({
    query: LANDING_LISTINGS_QUERY,
    variables: { limit: 6, offset: 0, filters: { featuredOnly: true } },
  });
  const [{ data: recentData, fetching: listingsLoading, error: listingsError }] = useQuery({
    query: LANDING_LISTINGS_QUERY,
    variables: { limit: 6, offset: 0 },
  });

  const [{ data: discoverData }] = useQuery({
    query: LANDING_LISTINGS_QUERY,
    variables: { limit: 20, offset: 0 },
  });

  const categories: Category[] = categoriesData?.categories ?? [];
  const featured: Listing[] = featuredData?.listingsPage?.results ?? [];
  const recent: Listing[] = recentData?.listingsPage?.results ?? [];
  const listings = useMemo(() => {
    const seen = new Set<string>();
    return [...featured, ...recent].filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    }).slice(0, 6);
  }, [featured, recent]);
  const categoryImages = useMemo(() => {
    const images = new Map<string, string>();

    for (const listing of [...featured, ...recent]) {
      const slug = listing.category?.slug;
      const image = listingImage(listing.images);

      if (slug && image && !images.has(slug)) {
        images.set(slug, image);
      }
    }

    return Array.from(images, ([categorySlug, imageUrl]) => ({
      categorySlug,
      imageUrl,
    }));
  }, [featured, recent]);

  const discoverListings = useMemo(() => {
    const existingIds = new Set(listings.map((item) => item.id));
    const pool: Listing[] = discoverData?.listingsPage?.results ?? [];

    return pool.filter((item) => !existingIds.has(item.id)).slice(0, 8);
  }, [discoverData, listings]);

  const posts = useMemo(() => getLatestPosts(3), []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = search.trim();
    navigate(q ? `/listings?q=${encodeURIComponent(q)}` : "/listings");
  }

  return (
    <Box sx={{ bgcolor: "#F8F9FB", color: INK, pb: 5 }}>
      <UnifiedMarketHero
        title="Find the best deals and opportunities on Makutanoni"
        subtitle="Explore vehicles, equipment, property and more. Find opportunities and connect directly with sellers."
        query={search}
        onQueryChange={setSearch}
        onSearch={submitSearch}
        imageUrls={listings.map((listing) => listingImage(listing.images)).filter(Boolean)}
      />

      <Container maxWidth="lg" sx={{ pt: { xs: 3, md: 4 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "end" }} spacing={1} sx={{ mb: 3 }}>
          <Box><Typography sx={sectionHeading}>Explore Categories</Typography></Box>
          <Button endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/listings")} sx={{ alignSelf: "flex-start", color: GOLD, fontWeight: 800 }}>View all listings</Button>
        </Stack>
        {categoriesLoading && !categories.length ? <CircularProgress size={26} /> : categories.length ? (
          <MarketCategoryTiles categories={categories} categoryImages={categoryImages} />
        ) : <Typography sx={{ color: MUTED }}>Categories will appear here when available.</Typography>}
      </Container>

      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "end" }} spacing={1} sx={{ mb: 3 }}>
          <Box><Typography sx={sectionHeading}>Featured Listings</Typography></Box>
          <Button endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/listings")} sx={{ alignSelf: "flex-start", color: GOLD, fontWeight: 800 }}>Browse marketplace</Button>
        </Stack>
        {listingsLoading && !listings.length ? <CircularProgress size={26} /> : listings.length ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: 1.6 }}>
            {listings.map((listing) => {
              const image = listingImage(listing.images);
              return (
                <Card key={listing.id} component="button" onClick={() => navigate(`/listing/${listing.id}`)} sx={{ width: "100%", p: 0, border: `1px solid ${BORDER}`, borderRadius: 1.5, textAlign: "left", font: "inherit", bgcolor: "white", cursor: "pointer", overflow: "hidden", transition: "transform .2s, box-shadow .2s", "&:hover": { transform: "translateY(-4px)", boxShadow: "0 15px 35px rgba(22,34,50,.12)" } }}>
                  <Box sx={{ position: "relative", height: { xs: 112, sm: 145 }, bgcolor: "#E9EDF1", display: "grid", placeItems: "center" }}>
                    {image ? <Box component="img" src={image} alt={listing.title} loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <CategoryRoundedIcon sx={{ color: "#AEB6C1", fontSize: 58 }} />}
                    {listing.isFeatured && <Chip size="small" label="Featured" sx={{ position: "absolute", top: 12, left: 12, bgcolor: GOLD, color: "white", fontWeight: 800 }} />}
                  </Box>
                  <CardContent sx={{ p: 1.3 }}>
                    <Typography sx={{ fontWeight: 800, color: INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{listing.title}</Typography>
                    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.7, color: MUTED }}><PlaceRoundedIcon sx={{ fontSize: 16 }} /><Typography sx={{ fontSize: 11 }}>{[listing.city, listing.region].filter(Boolean).join(", ") || "Location not specified"}</Typography></Stack>
                    <Typography sx={{ fontSize: { xs: 14, sm: 17 }, fontWeight: 900, color: GOLD, mt: 0.7 }}>{priceLabel(listing.price, listing.currency || "USD")}</Typography>
                  </CardContent>
                </Card>
              );
            })}
          </Box>
        ) : <Box sx={{ bgcolor: "white", border: `1px solid ${BORDER}`, borderRadius: 3, p: 4 }}><Typography sx={{ color: MUTED }}>{listingsError ? "Listings are temporarily unavailable. Please try again shortly." : "No listings are available yet. Explore the marketplace or check back soon."}</Typography><Button sx={{ mt: 2 }} onClick={() => navigate("/listings")}>Explore marketplace</Button></Box>}
      </Container>

      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}><AdBanner /></Container>

      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}>
        <Box sx={{ borderRadius: 2, p: { xs: 3, md: 4 }, bgcolor: "#171717", color: "white", background: "linear-gradient(115deg,#171717,#393939)" }}>
          <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ md: "center" }} spacing={3}>
            <Box sx={{ maxWidth: 650 }}><StorefrontRoundedIcon sx={{ color: "#e5e5e5", fontSize: 36, mb: 1 }} /><Typography sx={{ fontSize: { xs: 27, md: 36 }, fontWeight: 900, lineHeight: 1.2 }}>Are you a dealer?</Typography><Typography sx={{ color: "rgba(255,255,255,.8)", mt: 1.5, lineHeight: 1.7 }}>Join Makutanoni, create your seller profile, and showcase your listings to interested buyers.</Typography></Box>
            <Button variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/register")} sx={{ bgcolor: GOLD, color: "white", px: 3, py: 1.5, whiteSpace: "nowrap", fontWeight: 800, "&:hover": { bgcolor: "#404040" } }}>Start selling today</Button>
          </Stack>
        </Box>
      </Container>

      {discoverListings.length > 0 && (
        <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Typography sx={sectionHeading}>
              Discover More
            </Typography>
            <Button
              onClick={() => navigate("/listings")}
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
            {discoverListings.map((listing) => {
              const image = listingImage(listing.images);

              return (
                <Card
                  key={listing.id}
                  component="button"
                  onClick={() => navigate(`/listing/${listing.id}`)}
                  sx={{
                    flex: {
                      xs: "0 0 44%",
                      sm: "0 0 30%",
                      md: "0 0 calc((100% - 4.5rem) / 4)",
                    },
                    minWidth: 0,
                    p: 0,
                    textAlign: "left",
                    font: "inherit",
                    border: `1px solid ${BORDER}`,
                    borderRadius: 2,
                    overflow: "hidden",
                    cursor: "pointer",
                    scrollSnapAlign: "start",
                    bgcolor: "white",
                  }}
                >
                  <Box
                    sx={{
                      height: { xs: 115, md: 145 },
                      bgcolor: "#ECECEC",
                    }}
                  >
                    {image && (
                      <Box
                        component="img"
                        src={image}
                        alt={listing.title}
                        loading="lazy"
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    )}
                  </Box>

                  <Box sx={{ p: 1.4 }}>
                    <Typography
                      sx={{
                        fontWeight: 800,
                        fontSize: 13,
                        color: INK,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {listing.title}
                    </Typography>

                    <Typography
                      sx={{
                        fontWeight: 900,
                        fontSize: 15,
                        mt: 0.6,
                        color: GOLD,
                      }}
                    >
                      {priceLabel(listing.price, listing.currency || "USD")}
                    </Typography>

                    <Typography
                      sx={{ fontSize: 11, color: MUTED, mt: 0.5 }}
                    >
                      {[listing.city, listing.region].filter(Boolean).join(", ") ||
                        "Location not specified"}
                    </Typography>
                  </Box>
                </Card>
              );
            })}
          </Box>
        </Container>
      )}

      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}>
        <Box sx={{ textAlign: "center", mb: 4 }}><Typography sx={sectionHeading}>How it works</Typography></Box>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" }, gap: 1.5 }}>
          {[
            { n: "01", title: "Search", body: "Find what you need." },
            { n: "02", title: "Explore", body: "View detailed listings." },
            { n: "03", title: "Contact", body: "Get in touch with sellers." },
            { n: "04", title: "Make a deal", body: "Agree directly with the seller." },
          ].map((step) => <Card key={step.n} sx={{ border: `1px solid ${BORDER}`, borderRadius: 3, boxShadow: "none" }}><CardContent sx={{ p: 2 }}><Typography sx={{ color: GOLD, fontWeight: 900, fontSize: 19 }}>{step.n}</Typography><Typography sx={{ fontWeight: 800, color: INK, mt: 0.7, fontSize: 15 }}>{step.title}</Typography><Typography sx={{ color: MUTED, mt: 0.5, fontSize: 12, lineHeight: 1.5 }}>{step.body}</Typography></CardContent></Card>)}
        </Box>
      </Container>

      {posts.length > 0 && <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}><Typography sx={sectionHeading}>Guides &amp; Insights</Typography><Button onClick={() => navigate("/blog")} endIcon={<ArrowForwardRoundedIcon />} sx={{ color: GOLD, fontWeight: 800 }}>Read more</Button></Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))" }, gap: { xs: 1.25, md: 2.5 } }}>
          {posts.map((post) => <Card key={post.slug} component="button" onClick={() => navigate(`/blog/${post.slug}`)} sx={{ textAlign: "left", width: "100%", p: 0, font: "inherit", cursor: "pointer", border: `1px solid ${BORDER}`, borderRadius: 3, overflow: "hidden" }}>
            {post.coverImage && <Box component="img" src={post.coverImage} alt="" loading="lazy" sx={{ width: "100%", height: { xs: 105, md: 155 }, objectFit: "cover" }} />}
            <CardContent sx={{ p: 2.5 }}><Typography sx={{ color: GOLD, fontSize: 12, fontWeight: 800 }}>{post.category}</Typography><Typography sx={{ color: INK, fontWeight: 800, mt: 0.7 }}>{post.title}</Typography><Typography sx={{ color: MUTED, fontSize: 13, mt: 1, lineHeight: 1.6 }}>{post.excerpt}</Typography></CardContent>
          </Card>)}
        </Box>
      </Container>}

      <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 5 } }}><AdBanner /></Container>
    </Box>
  );
}
