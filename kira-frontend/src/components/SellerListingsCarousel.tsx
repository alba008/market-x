// MAKUTANONI_SELLER_LISTINGS_CAROUSEL_V1

import { useEffect, useRef, useState } from "react";
import { gql, useQuery } from "urql";
import { useNavigate } from "react-router-dom";
import {
  Box,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import ChevronLeftRoundedIcon from
  "@mui/icons-material/ChevronLeftRounded";

import ChevronRightRoundedIcon from
  "@mui/icons-material/ChevronRightRounded";

import MakutanoniProductCard from "./MakutanoniProductCard";

const MORE_FROM_SELLER = gql`
  query MoreFromSeller($listingId: ID!) {
    moreFromSeller(listingId: $listingId) {
      id
      title
      price
      currency
      city
      region
      country
      isFeatured
      category {
        name
      }
      images {
        imageUrl
        thumbnailUrl
        isCover
        sortOrder
      }
    }
  }
`;

type ListingImage = {
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  isCover?: boolean;
  sortOrder?: number;
};

type SellerListing = {
  id: string;
  title: string;
  price?: string | number | null;
  currency?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  isFeatured?: boolean;
  category?: { name: string } | null;
  images?: ListingImage[];
};

type Props = {
  listingId: string;
};

function formatPrice(
  price: SellerListing["price"],
  currency: SellerListing["currency"]
): string {
  if (price == null || String(price).trim() === "") {
    return "Price on request";
  }

  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Price on request";
  }

  return [
    currency || "",
    amount.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }),
  ].filter(Boolean).join(" ");
}

function coverImage(item: SellerListing): string | undefined {
  const images = [...(item.images || [])].sort(
    (a, b) =>
      Number(Boolean(b.isCover)) -
      Number(Boolean(a.isCover)) ||
      (a.sortOrder || 0) - (b.sortOrder || 0)
  );

  for (const image of images) {
    const url = image.thumbnailUrl || image.imageUrl;

    if (url && /^https?:\/\//i.test(url)) {
      return url;
    }
  }

  return undefined;
}

export default function SellerListingsCarousel({
  listingId,
}: Props) {
  const navigate = useNavigate();

  const rail = useRef<HTMLDivElement | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const [result] = useQuery<{
    moreFromSeller: SellerListing[];
  }>({
    query: MORE_FROM_SELLER,
    variables: { listingId },
    pause: !listingId,
    requestPolicy: "network-only",
  });

  const items = (result.data?.moreFromSeller || [])
    .filter(item => String(item.id) !== String(listingId))
    .slice(0, 5);

  const visible =
    !result.fetching && !result.error && items.length > 0;

  useEffect(() => {
    const element = rail.current;

    if (!element || !visible) return;

    const update = () => {
      setCanScrollLeft(element.scrollLeft > 2);

      setCanScrollRight(
        element.scrollLeft + element.clientWidth <
        element.scrollWidth - 2
      );
    };

    element.scrollLeft = 0;

    update();

    element.addEventListener("scroll", update, {
      passive: true,
    });

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [listingId, visible, items.length]);

  function scroll(direction: number) {
    const element = rail.current;

    if (!element) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  if (!visible) return null;

  return (
    <Box
      component="section"
      aria-label="More from this seller"
      sx={{
        mt: { xs: 3, md: 5 },
        minWidth: 0,
        width: "100%",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{ mb: 2 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{
              fontSize: { xs: 19, md: 24 },
              fontWeight: 700,
              letterSpacing: "-0.025em",
              color: "#171717",
            }}
          >
            More from this seller
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: 12, md: 14 },
              color: "#666666",
              mt: 0.5,
            }}
          >
            Explore more of their available inventory.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={0.75}
          sx={{
            display: { xs: "none", md: "flex" },
            flexShrink: 0,
          }}
        >
          <IconButton
            aria-label="Previous seller listings"
            disabled={!canScrollLeft}
            onClick={() => scroll(-1)}
            sx={{
              border: "1px solid #E4E4E4",
              bgcolor: "#FFFFFF",
              color: "#171717",
            }}
          >
            <ChevronLeftRoundedIcon />
          </IconButton>

          <IconButton
            aria-label="Next seller listings"
            disabled={!canScrollRight}
            onClick={() => scroll(1)}
            sx={{
              border: "1px solid #E4E4E4",
              bgcolor: "#FFFFFF",
              color: "#171717",
            }}
          >
            <ChevronRightRoundedIcon />
          </IconButton>
        </Stack>
      </Stack>

      <Box
        ref={rail}
        sx={{
          display: "flex",
          gap: { xs: 1.25, md: 2 },
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          overscrollBehaviorX: "contain",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
          pb: 1,
          pt: 0.5,
        }}
      >
        {items.map(item => (
          <Box
            key={item.id}
            sx={{
              flexShrink: 0,
              flexBasis: {
                xs: "46%",
                sm: "31%",
                md: "calc((100% - 48px) / 4)",
                lg: "calc((100% - 64px) / 5)",
              },
              minWidth: 0,
              scrollSnapAlign: "start",
            }}
          >
            <MakutanoniProductCard
              title={item.title}
              price={formatPrice(
                item.price,
                item.currency
              )}
              location={[
                item.city,
                item.region,
                item.country,
              ].filter(Boolean).join(", ")}
              category={item.category?.name}
              image={coverImage(item)}
              featured={Boolean(item.isFeatured)}
              onClick={() =>
                navigate(`/listing/${item.id}`)
              }
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
