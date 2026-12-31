// MAKUTANONI_HERO_NAVIGATION_V1
// MAKUTANONI_COMMERCIAL_IDENTITY_V1
import { useQuery } from "urql";
import { Link as RouterLink } from "react-router-dom";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { useEffect, useState, type FormEvent } from "react";
import {
  Box,
  Button,
  Container,
  IconButton,
  Stack,
  InputBase,
  Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";



type Props = {
  title: string;
  subtitle: string;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  imageUrl?: string;
  imageUrls?: string[];
  compact?: boolean;
};

export default function UnifiedMarketHero({
  title,
  subtitle,
  query,
  onQueryChange,
  onSearch,
  compact = false,
}: Props) {
  // MAKUTANONI_REAL_VEHICLE_HERO_V1
  
const [{ data }] = useQuery<{
  heroSlides: {
    id: string;
    imageUrl: string;
    title: string;
    subtitle: string;
    sortOrder: number;
  }[];
}>({
  query: `
    query MarketplaceHeroSlides {
      heroSlides {
        id
        imageUrl
        title
        subtitle
        sortOrder
      }
    }
  `,
  requestPolicy: "network-only",
});

// MAKUTANONI_HERO_CMS_V2
const slides = (data?.heroSlides ?? []).map((slide) => ({
  title: slide.title || title,
  subtitle: slide.subtitle || subtitle,
  desktop: slide.imageUrl.replace("http://api.makutanoni.com/", "https://api.makutanoni.com/"),
  mobile: slide.imageUrl.replace("http://api.makutanoni.com/", "https://api.makutanoni.com/"),
}));


  const images = slides.map((slide) => slide.desktop);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const imageKey = images.join("|");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActive(0);
  }, [imageKey]);

  useEffect(() => {
    if (images.length < 2 || paused) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActive((previous) => (previous + 1) % images.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [images.length, paused]);

  const changeSlide = (direction: number) => {
    if (images.length < 2) return;
    setActive((previous) =>
      (previous + direction + images.length) % images.length
    );
  };


  // MAKUTANONI_IMMERSIVE_HERO_V1
  return (
    <Box
      component="section"
      id="makutanoni-home-hero"
      aria-label="Makutanoni marketplace"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(
          event.relatedTarget as Node | null
        )) {
          setPaused(false);
        }
      }}
      onTouchStart={(event) =>
        setTouchStart(event.touches[0].clientX)
      }
      onTouchCancel={() => setTouchStart(null)}
      onTouchEnd={(event) => {
        if (touchStart === null) return;
        const distance =
          event.changedTouches[0].clientX - touchStart;

        if (Math.abs(distance) > 50) {
          changeSlide(distance < 0 ? 1 : -1);
        }

        setTouchStart(null);
      }}
      sx={{
        position: "relative",
        isolation: "isolate",
        mt: { xs: "-57px", sm: "-61px", md: "-65px" },
        overflow: "hidden",
        bgcolor: "#171717",
        color: "#FFFFFF",
        minHeight: compact
          ? { xs: 380, md: 460 }
          : { xs: 460, sm: 520, md: 600 },
        display: "flex",
        alignItems: "center",
      }}
    >
      {/* CMS-managed photography */}
      {images.map((image, index) => (
        <Box
          key={`${image}-${index}`}
          component="img"
          src={image}
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: {
              xs: "center",
              md: "center 55%",
            },
            opacity: index === active ? 1 : 0,
            transition: "opacity 850ms ease-in-out",
            "@media (prefers-reduced-motion: reduce)": {
              transition: "none",
            },
            zIndex: -3,
          }}
        />
      ))}

      {/* Contrast protection for dynamic CMS images */}
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          zIndex: -2,
          pointerEvents: "none",
          background: {
            xs: "linear-gradient(180deg,rgba(0,0,0,.68),rgba(0,0,0,.58) 45%,rgba(0,0,0,.86))",
            md: "linear-gradient(180deg,rgba(0,0,0,.65),transparent 28%), linear-gradient(90deg,rgba(0,0,0,.88),rgba(0,0,0,.65) 45%,rgba(0,0,0,.15) 100%)",
          },
        }}
      />

      <Container
        maxWidth="lg"
        sx={{
          position: "relative",
          pt: { xs: 11, sm: 12, md: 14 },
          pb: { xs: 10, md: 10 },
        }}
      >
        <Stack
          spacing={{ xs: 2, md: 2.75 }}
          sx={{ maxWidth: 720 }}
        >
          <Typography
            sx={{
              color: "#FFFFFF",
              fontSize: { xs: 10, md: 11 },
              fontWeight: 600,
              letterSpacing: "0.2em",
            }}
          >
            MAKUTANONI MARKETPLACE
          </Typography>

          <Typography
            component="h1"
            sx={{
              color: "#FFFFFF",
              fontSize: {
                xs: 38,
                sm: 52,
                md: 66,
                lg: 72,
              },
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.055em",
              maxWidth: 690,
              overflowWrap: "break-word",
            }}
          >
            {title}
          </Typography>

          <Typography
            sx={{
              color: "rgba(255,255,255,.86)",
              fontSize: { xs: 14, md: 17 },
              lineHeight: 1.65,
              maxWidth: 520,
            }}
          >
            {subtitle}
          </Typography>

          <Box
            component="form"
            onSubmit={onSearch}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              bgcolor: "#FFFFFF",
              color: "#171717",
              borderRadius: "10px",
              p: 0.75,
              maxWidth: 600,
              minWidth: 0,
              boxShadow: "0 12px 32px rgba(0,0,0,.15)",
            }}
          >
            <SearchRoundedIcon
              sx={{
                ml: 1,
                color: "#666666",
                flexShrink: 0,
              }}
            />

            <InputBase
              fullWidth
              placeholder="What are you looking for?"
              inputProps={{
                "aria-label": "Search marketplace",
              }}
              value={query}
              onChange={(event) =>
                onQueryChange(event.target.value)
              }
              sx={{
                flex: 1,
                minWidth: 0,
                color: "#171717",
                fontSize: { xs: 13, md: 15 },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              disableElevation
              sx={{
                bgcolor: "#171717",
                color: "#FFFFFF",
                borderRadius: "7px",
                px: { xs: 2, md: 3 },
                minHeight: 44,
                flexShrink: 0,
                "&:hover": { bgcolor: "#353535" },
              }}
            >
              Search
            </Button>
          </Box>

          <Button
            component={RouterLink}
            to="/marketplace"
            endIcon={<ArrowForwardRoundedIcon />}
            sx={{
              alignSelf: "flex-start",
              color: "#FFFFFF",
              borderRadius: "6px",
              px: 1.5,
              py: 1,
              border: "1px solid rgba(255,255,255,.55)",
              fontWeight: 600,
              "&:hover": {
                bgcolor: "rgba(255,255,255,.12)",
              },
            }}
          >
            Explore marketplace
          </Button>
        </Stack>
      </Container>

      {images.length > 1 && (
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            position: "absolute",
            bottom: { xs: 16, md: 24 },
            right: { xs: 16, md: 32 },
          }}
        >
          <IconButton
            aria-label="Previous featured image"
            onClick={() => changeSlide(-1)}
            sx={{
              color: "#FFFFFF",
              border: "1px solid rgba(255,255,255,.5)",
              bgcolor: "rgba(0,0,0,.35)",
              "&:hover": { bgcolor: "rgba(0,0,0,.6)" },
            }}
          >
            <ArrowBackIosNewRoundedIcon fontSize="small" />
          </IconButton>

          {images.map((image, index) => (
            <Box
              key={`${image}-${index}`}
              component="button"
              type="button"
              aria-label={`Show slide ${index + 1}`}
              aria-pressed={index === active}
              onClick={() => setActive(index)}
              sx={{
                width: 24,
                height: 32,
                border: 0,
                bgcolor: "transparent",
                cursor: "pointer",
                p: 0,
                display: "grid",
                placeItems: "center",
                "&::after": {
                  content: '""',
                  width: index === active ? 22 : 7,
                  height: 6,
                  borderRadius: 4,
                  bgcolor: index === active
                    ? "#FFFFFF"
                    : "rgba(255,255,255,.5)",
                },
              }}
            />
          ))}

          <IconButton
            aria-label="Next featured image"
            onClick={() => changeSlide(1)}
            sx={{
              color: "#FFFFFF",
              border: "1px solid rgba(255,255,255,.5)",
              bgcolor: "rgba(0,0,0,.35)",
              "&:hover": { bgcolor: "rgba(0,0,0,.6)" },
            }}
          >
            <ArrowForwardIosRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
      )}
    </Box>
  );
}
