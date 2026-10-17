import { useRef } from "react";
import { Box, Card, IconButton, Typography } from "@mui/material";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";


type Category = {
  id: string;
  name: string;
  slug: string;
};

type CategoryImage = {
  categorySlug: string;
  imageUrl: string;
};

type Props = {
  categories: Category[];
  categoryImages?: CategoryImage[];
  selectedCategory?: string;
  onSelectCategory?: (slug: string) => void;
};

const fallbackImages: { match: RegExp; path: string }[] = [
  { match: /vehicle|car|automotive|motor/i, path: "/categories/vehicles.jpg" },
  { match: /machine|equipment|agricultur/i, path: "/categories/heavy-machines.jpg" },
  { match: /property|real.estate|housing/i, path: "/categories/realestate.jpg" },
  { match: /electronic|phone|computer/i, path: "/categories/electronics.jpg" },
  { match: /job|service|business/i, path: "/categories/jobs.jpg" },
  { match: /fashion|clothing|retail/i, path: "/categories/fashion.jpg" },
  { match: /mineral|gold|gem/i, path: "/categories/minerals.jpg" },
];

export default function MarketCategoryTiles({
  categories,
  categoryImages = [],
  selectedCategory = "",
  onSelectCategory,
}: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  function scroll(direction: number) {
    scroller.current?.scrollBy({
      left: direction * 440,
      behavior: "smooth",
    });
  }

  if (!categories.length) return null;

  return (
    <Box sx={{ position: "relative" }}>
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          justifyContent: "flex-end",
          gap: 1,
          mb: 1.5,
        }}
      >
        <IconButton aria-label="Previous categories" onClick={() => scroll(-1)}>
          <ChevronLeftRoundedIcon />
        </IconButton>
        <IconButton aria-label="Next categories" onClick={() => scroll(1)}>
          <ChevronRightRoundedIcon />
        </IconButton>
      </Box>

      <Box
        ref={scroller}
        sx={{
          display: "flex",
          gap: { xs: 1.2, md: 1.5 },
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          pb: 1,
        }}
      >
        {categories.map((category) => {
          const realImage = categoryImages.find(
            (item) => item.categorySlug === category.slug
          )?.imageUrl;

          const fallback = fallbackImages.find((item) =>
            item.match.test(`${category.slug} ${category.name}`)
          )?.path;

          const image = realImage || fallback;

          return (
            <Card
              key={category.id}
              component="button"
              onClick={() => onSelectCategory?.(
                selectedCategory === category.slug ? "" : category.slug
              )}
              sx={{
                flex: "0 0 auto",
                width: { xs: 96, sm: 112, md: 124 },
                p: 0,
                textAlign: "left",
                borderRadius: 3,
                overflow: "visible",
                cursor: "pointer",
                border: "none",
                bgcolor: "#fff",
                font: "inherit",
                scrollSnapAlign: "start",
                boxShadow: "none",
                transition: "transform .2s",
                "&:hover": { transform: "translateY(-3px)" },
              }}
            >
              <Box
                sx={{
                  height: { xs: 86, sm: 100, md: 110 },
                  width: { xs: 86, sm: 100, md: 110 },
                  mx: "auto",
                  mt: 1,
                  borderRadius: "50%",
                  border: selectedCategory === category.slug
                    ? "3px solid #B58B35"
                    : "2px solid #E8E8E8",
                  bgcolor: "#ECECEC",
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                }}
              >
                {image ? (
                  <Box
                    component="img"
                    src={image}
                    alt={category.name}
                    loading="lazy"
                    onError={(event) => {
                      const img = event.currentTarget;
                      if (fallback && img.src !== new URL(fallback, window.location.origin).href) {
                        img.src = fallback;
                      } else {
                        img.style.display = "none";
                      }
                    }}
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <CategoryRoundedIcon sx={{ color: "#999", fontSize: 32 }} />
                )}
              </Box>

              <Box sx={{ px: 0.5, py: 1.1, textAlign: "center" }}>
                <Typography
                  sx={{
                    fontSize: { xs: 11, md: 12.5 },
                    fontWeight: 800,
                    color: "#171717",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {category.name}
                </Typography>
              </Box>
            </Card>
          );
        })}
      </Box>
    </Box>
  );
}
