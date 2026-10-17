import { useEffect, useMemo, useRef, useState } from "react";
import { gql, useQuery, useMutation } from "urql";

import {
  Box,
  Container,
  Button,
  Stack,
  TextField,
  Typography,
  Pagination,
  InputAdornment,
  CircularProgress,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import DevicesOtherRoundedIcon from "@mui/icons-material/DevicesOtherRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import WorkRoundedIcon from "@mui/icons-material/WorkRounded";
import ShoppingBagRoundedIcon from "@mui/icons-material/ShoppingBagRounded";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import AgricultureRoundedIcon from "@mui/icons-material/AgricultureRounded";
import DiamondRoundedIcon from "@mui/icons-material/DiamondRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import { useNavigate } from "react-router-dom";

import MarketplaceHero from "../components/MarketplaceHero";
import AdBanner from "../components/AdBanner";

import { CATEGORIES_QUERY } from "../graphql/listing_manage.ts";

/* =========================
   QUERY
========================= */

const LISTINGS_QUERY = gql`
  query Listings(
    $filters: ListingsFilterInput
    $limit: Int!
    $offset: Int!
  ) {
    listingsPage(
      filters: $filters
      pagination: {
        limit: $limit
        offset: $offset
      }
    ) {
      totalCount

      results {
        id
        title
        price
        currency
        city
        isFeatured

        dealer {
          dealershipName
        }

        images {
          imageUrl
          thumbnailUrl
        }

        viewsCount
        isFavorited
        createdAt
        updatedAt
      }
    }
  }
`;

const TOGGLE_FAVORITE = gql`
  mutation ToggleFavorite($listingId: ID!) {
    toggleFavorite(listingId: $listingId)
  }
`;

/* =========================
   HELPERS
========================= */

const money = (n: any, currency = "USD") =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(Number(n || 0));

/* =========================
   CATEGORY VISUALS
========================= */

const CATEGORY_VISUALS: any = {
  vehicles: {
    Icon: DirectionsCarRoundedIcon,
    glow: "rgba(201,162,77,.4)",
    img: "/categories/vehicles.jpg",
  },

  electronics: {
    Icon: DevicesOtherRoundedIcon,
    glow: "rgba(100,210,255,.4)",
    img: "/categories/electronics.jpg",
  },

  real_estate: {
    Icon: ApartmentRoundedIcon,
    glow: "rgba(125,245,180,.4)",
    img: "/categories/realestate.jpg",
  },

  jobs: {
    Icon: WorkRoundedIcon,
    glow: "rgba(255,180,110,.4)",
    img: "/categories/jobs.jpg",
  },

  fashion: {
    Icon: ShoppingBagRoundedIcon,
    glow: "rgba(255,120,210,.4)",
    img: "/categories/fashion.jpg",
  },

  heavy_machines: {
    Icon: AgricultureRoundedIcon,
    glow: "rgba(255,170,0,.4)",
    img: "/categories/heavy-machines.jpg",
  },

  home: {
    Icon: HomeRoundedIcon,
    glow: "rgba(120,255,180,.4)",
    img: "/categories/homes.jpg",
  },

  minerals: {
    Icon: DiamondRoundedIcon,
    glow: "rgba(0,220,255,.4)",
    img: "/categories/minerals.jpg",
  },

  default: {
    Icon: MoreHorizRoundedIcon,
    glow: "rgba(255,255,255,.2)",
  },
};

/* =========================
   CARD
========================= */

function ListingCard({ item, onClick, onFav }: any) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const photos = (Array.isArray(item.images) ? item.images : [])
    .map((image: any) => image?.thumbnailUrl || image?.imageUrl || "")
    .filter(Boolean);

  const total = photos.length;
  const currentIndex = Math.min(photoIndex, Math.max(0, total - 1));

  const movePhoto = (direction: number) => {
    if (total <= 1) return;
    setPhotoIndex((previous) => (previous + direction + total) % total);
  };

  return (
    <Box
      onClick={(event) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          event.stopPropagation();
          return;
        }
        onClick();
      }}
      sx={{
        cursor: "pointer",
        borderRadius: 3,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.08)",
        transition: ".3s",
        "&:hover": {
          transform: "translateY(-6px)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
        },
      }}
    >
      <Box
        sx={{ position: "relative", height: 180, overflow: "hidden" }}
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null || total <= 1) return;
          const distance = event.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(distance) > 40) {
            suppressClick.current = true;
            movePhoto(distance < 0 ? 1 : -1);
          }
        }}
        onTouchCancel={() => {
          touchStartX.current = null;
        }}
      >
        {total > 0 ? (
          <Box
            component="img"
            src={photos[currentIndex]}
            alt={`${item.title} - photo ${currentIndex + 1}`}
            loading="lazy"
            draggable={false}
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              userSelect: "none",
            }}
          />
        ) : (
          <Box
            sx={{
              height: "100%",
              display: "grid",
              placeItems: "center",
              bgcolor: "action.hover",
              color: "text.secondary",
              fontSize: 13,
            }}
          >
            No photo available
          </Box>
        )}

        {total > 1 && (
          <>
            <Box
              component="button"
              type="button"
              aria-label="Previous photo"
              onClick={(event) => {
                event.stopPropagation();
                movePhoto(-1);
              }}
              sx={{
                position: "absolute",
                left: 8,
                top: "50%",
                transform: "translateY(-50%)",
                border: 0,
                borderRadius: "50%",
                width: 32,
                height: 32,
                display: "grid",
                placeItems: "center",
                bgcolor: "rgba(0,0,0,.55)",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              <ChevronLeftRoundedIcon fontSize="small" />
            </Box>

            <Box
              component="button"
              type="button"
              aria-label="Next photo"
              onClick={(event) => {
                event.stopPropagation();
                movePhoto(1);
              }}
              sx={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%)",
                border: 0,
                borderRadius: "50%",
                width: 32,
                height: 32,
                display: "grid",
                placeItems: "center",
                bgcolor: "rgba(0,0,0,.55)",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              <ChevronRightRoundedIcon fontSize="small" />
            </Box>

            <Box
              sx={{
                position: "absolute",
                bottom: 9,
                right: 10,
                bgcolor: "rgba(0,0,0,.65)",
                color: "#fff",
                px: 1,
                py: 0.35,
                borderRadius: 2,
                fontSize: 11,
                fontWeight: 700,
                pointerEvents: "none",
              }}
            >
              {currentIndex + 1} / {total}
            </Box>
          </>
        )}
      </Box>

      <Box sx={{ p: 1.3 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
          {item.title}
        </Typography>

        <Typography sx={{ fontSize: 11, opacity: 0.7 }}>
          {item.city}
        </Typography>

        <Typography sx={{ fontWeight: 800 }}>
          {money(item.price, item.currency)}
        </Typography>

        <Stack direction="row" justifyContent="space-between" mt={1}>
          <Typography sx={{ fontSize: 10 }}>
            👁 {item.viewsCount || 0}
          </Typography>

          <Typography
            sx={{
              mt: 1,
              fontSize: "0.82rem",
              color: "text.secondary",
              fontWeight: 700,
              px: 0.5,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {item.dealer?.dealershipName || "Dealer"}
          </Typography>

          <Typography
            onClick={(event) => {
              event.stopPropagation();
              onFav();
            }}
            sx={{ fontSize: 10, cursor: "pointer" }}
          >
            {item.isFavorited ? "Saved" : "Save"}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

/* =========================
   PAGE
========================= */

export default function MarketplaceV2() {
  const nav = useNavigate();

  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  const LIMIT = 8;
  const offset = (page - 1) * LIMIT;

  /* SEARCH DEBOUNCE */

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput);
      setPage(1);
    }, 300);

    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => {
    setPage(1);
  }, [category]);

  /* CATEGORIES */

  const [{ data: categoriesData, fetching: loadingCategories }] = useQuery({
    query: CATEGORIES_QUERY,
  });

  const categories: any[] = [
    {
      id: 0,
      name: "All",
      slug: "",
    },
    ...(categoriesData?.categories || []),
  ];

 /* FEATURED */

const [{ data: featuredData,}] = useQuery({
  query: LISTINGS_QUERY,
  variables: {
    filters: {
      featuredOnly: true,
      categorySlug: category || undefined,
    },
    limit: 4,
    offset: 0,
  },
});

const featured = featuredData?.listingsPage?.results || [];

/* RECENT */

const [{ data: recentData, fetching: fetchingRecent }] = useQuery({
  query: LISTINGS_QUERY,
  variables: {
    filters: {
      q: q || undefined,
      categorySlug: category || undefined,
    },
    limit: LIMIT,
    offset,
  },
});

const rawListings = recentData?.listingsPage?.results || [];

const recentListings = useMemo(() => {
  return [...rawListings].sort((a: any, b: any) => {
    const bDate = new Date(b.createdAt || b.updatedAt || 0).getTime();
    const aDate = new Date(a.createdAt || a.updatedAt || 0).getTime();
    return bDate - aDate;
  });
}, [rawListings]);

const total = recentData?.listingsPage?.totalCount || 0;
const pages = Math.max(1, Math.ceil(total / LIMIT));

  const [, toggleFav] = useMutation(TOGGLE_FAVORITE);

  return (
    <>
      {/* SEARCH */}

      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          bgcolor: "#0b0b0b",
          py: 1,
        }}
      >
        <Container>
          <TextField
            fullWidth
            size="small"
            placeholder="Search listings..."
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon />
                </InputAdornment>
              ),

              sx: {
                borderRadius: 999,
                height: 40,
              },
            }}
          />
        </Container>
      </Box>

      <MarketplaceHero />

      <Container sx={{ py: 3 }}>
        {/* CATEGORY ORBS */}

        {loadingCategories ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 4,
            }}
          >
            <CircularProgress />
          </Box>
        ) : (
          <Box
            sx={{
              display: "flex",
              gap: 2,
              overflowX: "auto",
              mb: 3,
              pb: 1,

              "&::-webkit-scrollbar": {
                display: "none",
              },
            }}
          >
            {categories.map((c: any) => {
              const v = CATEGORY_VISUALS[c.slug] || CATEGORY_VISUALS.default;
              const Icon = v.Icon;
              const categoryImage = c.representativeImageUrl || v.img;

              return (
                <Box
                  key={c.slug}
                  onClick={() => setCategory(c.slug)}
                  sx={{
                    textAlign: "center",
                    cursor: "pointer",
                    minWidth: 90,
                  }}
                >
                  <Box
                    sx={{
                      width: 70,
                      height: 70,
                      borderRadius: "50%",
                      mx: "auto",

                      backgroundImage: categoryImage
                        ? `linear-gradient(rgba(0,0,0,.18),rgba(0,0,0,.35)), url("${categoryImage}")`
                        : "linear-gradient(135deg,#344054,#667085)",

                      backgroundSize: "cover",
                      backgroundPosition: "center",

                      border:
                        category === c.slug
                          ? "2px solid #f5deb3"
                          : "1px solid rgba(255,255,255,0.2)",

                      boxShadow:
                        category === c.slug ? `0 0 20px ${v.glow}` : "none",

                      display: "grid",
                      placeItems: "center",
                      transition: "all .25s ease",
                    }}
                  >
                    <Icon sx={{ color: "#fff", fontSize: 30 }} />
                  </Box>

                  <Typography
                    sx={{
                      fontSize: 12,
                      mt: 0.5,
                      fontWeight: 700,
                      color:
                        category === c.slug ? "#fff" : "rgba(255,255,255,.72)",
                    }}
                  >
                    {c.name}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        )}

        {/* ===================================================== */}
        {/* FEATURED + RECENT LISTINGS RESPONSIVE SECTION */}
        {/* ===================================================== */}

        <Box
          sx={{
            width: "100%",
            maxWidth: "100vw",
            overflowX: "hidden",

            px: {
              xs: 0.1,
              sm: 2,
              md: 3,
              lg: 4,
            },

            py: {
              xs: 2,
              md: 3,
            },
          }}
        >
          {/* ===================================================== */}
          {/* FEATURED SECTION */}
          {/* ===================================================== */}

          <Box
            sx={{
              mb: {
                xs: 5,
                md: 7,
              },
            }}
          >
            {/* HEADER */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                mb: 2.5,
              }}
            >
              <Typography
                sx={{
                  fontWeight: 900,

                  fontSize: {
                    xs: "1.15rem",
                    sm: "1.3rem",
                    md: "1.55rem",
                  },

                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                }}
              >
                Featured Listings
              </Typography>

              <Button
                onClick={() => nav("/listings")}
                variant="outlined"
                sx={{
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 800,
                  minWidth: "fit-content",

                  fontSize: {
                    xs: "0.75rem",
                    md: "0.9rem",
                  },

                  px: {
                    xs: 1.5,
                    md: 2.5,
                  },

                  py: {
                    xs: 0.6,
                    md: 0.9,
                  },

                  borderColor: "rgba(245,222,179,.35)",
                  color: "#f5deb3",

                  "&:hover": {
                    borderColor: "#fff",
                    background: "rgba(0,0,0,0.03)",
                  },
                }}
              >
                View All
              </Button>
            </Box>

            {/* HORIZONTAL LIST */}
            <Box
              sx={{
                display: "flex",

                gap: {
                  xs: 1.5,
                  md: 2,
                },

                overflowX: "auto",
                pb: 1,
                scrollSnapType: "x mandatory",

                "&::-webkit-scrollbar": {
                  display: "none",
                },
              }}
            >
              {featured.map((item: any) => (
                <Box
                  key={item.id}
                  sx={{
                    position: "relative",
                    flexShrink: 0,

                    width: {
                      xs: "72vw",
                      sm: 260,
                      md: 320,
                    },

                    maxWidth: {
                      xs: 280,
                      md: 320,
                    },

                    scrollSnapAlign: "start",
                  }}
                >
                  {/* FEATURED BADGE */}
                  <Box
                    sx={{
                      position: "absolute",
                      top: 10,
                      left: 10,
                      zIndex: 20,
                      background: "rgba(0,0,0,0.88)",
                      color: "#fff",
                      px: 1.2,
                      py: 0.45,
                      borderRadius: "999px",

                      fontSize: {
                        xs: "0.62rem",
                        md: "0.68rem",
                      },

                      fontWeight: 900,
                      letterSpacing: 0.4,
                      backdropFilter: "blur(10px)",
                    }}
                  >
                    FEATURED
                  </Box>

                  <ListingCard
                    item={item}
                    onClick={() => nav(`/listing/${item.id}`)}
                    onFav={() =>
                      toggleFav({
                        listingId: item.id,
                      })
                    }
                  />
                </Box>
              ))}
            </Box>
          </Box>

          {/* ADS */}
          <Box sx={{ height: { xs: 55, md: 45 }, mb: 3, mt: 5 }}>
            <AdBanner />
          </Box>

          {/* ===================================================== */}
          {/* RECENT SECTION */}
          {/* ===================================================== */}

          <Box>
            {/* HEADER */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                mb: 2.5,
                mt: 10,
              }}
            >
              <Typography
                sx={{
                  fontWeight: 900,

                  fontSize: {
                    xs: "1.15rem",
                    sm: "1.3rem",
                    md: "1.55rem",
                  },

                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                }}
              >
                Recent Listings
              </Typography>

              <Button
                onClick={() => nav("/listings")}
                variant="outlined"
                sx={{
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 800,
                  minWidth: "fit-content",

                  fontSize: {
                    xs: "0.75rem",
                    md: "0.9rem",
                  },

                  px: {
                    xs: 1.5,
                    md: 2.5,
                  },

                  py: {
                    xs: 0.6,
                    md: 0.9,
                  },

                  borderColor: "rgba(245,222,179,.35)",
                  color: "#f5deb3",

                  "&:hover": {
                    borderColor: "#fff",
                    background: "rgba(0,0,0,0.03)",
                  },
                }}
              >
                View All
              </Button>
            </Box>

            {/* RESPONSIVE GRID */}
            <Box
              sx={{
                display: "grid",

                gap: {
                  xs: 1.5,
                  sm: 2,
                },

                gridTemplateColumns: {
                  xs: "repeat(2, minmax(0,1fr))",
                  sm: "repeat(2, minmax(0,1fr))",
                  md: "repeat(4, minmax(0,1fr))",
                },
              }}
            >
              {fetchingRecent
                ? Array(8)
                    .fill(0)
                    .map((_, i: number) => (
                      <Box
                        key={i}
                        sx={{
                          width: "100%",

                          height: {
                            xs: 220,
                            sm: 240,
                            md: 260,
                          },

                          borderRadius: 4,
                          background:
                            "linear-gradient(135deg, rgba(0,0,0,0.04), rgba(0,0,0,0.08))",
                          animation: "pulse 1.5s infinite ease-in-out",
                        }}
                      />
                    ))
                : recentListings.map((item: any) => (
                    <Box
                      key={item.id}
                      sx={{
                        position: "relative",
                        width: "100%",
                        minWidth: 0,
                      }}
                    >
                      <ListingCard
                        item={item}
                        onClick={() => nav(`/listing/${item.id}`)}
                        onFav={() =>
                          toggleFav({
                            listingId: item.id,
                          })
                        }
                      />
                    </Box>
                  ))}
            </Box>

            {!fetchingRecent && recentListings.length === 0 && (
              <Typography
                sx={{
                  mt: 3,
                  textAlign: "center",
                  color: "text.secondary",
                  fontWeight: 700,
                }}
              >
                No recent listings found.
              </Typography>
            )}
          </Box>
        </Box>

        <Stack alignItems="center" mt={3}>
          <Pagination
            count={pages}
            page={page}
            onChange={(_, p) => setPage(p)}
          />
        </Stack>

        {/* ADS */}
        <Box sx={{ height: { xs: 55, md: 45 }, mb: 3, mt:5 }}>
          <AdBanner />
        </Box>
      </Container>
    </>
  );
}