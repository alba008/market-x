import { useEffect, useState, type FormEvent } from "react";
import {
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";

const GOLD = "#B78B43";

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
  const slides = [
    {
      title,
      subtitle,
      desktop: "/marketplace/hero/hero-desktop.webp",
      mobile: "/marketplace/hero/hero-mobile.webp",
    },
    {
      title: "Vehicles & Heavy Equipment",
      subtitle: "Discover vehicles, machinery and equipment for your next move.",
      desktop: "/categories/heavy-machines.jpg",
      mobile: "/categories/vehicles.jpg",
    },
    {
      title: "Property & Lifestyle",
      subtitle: "Explore beautiful homes, property and everyday essentials.",
      desktop: "/categories/realestate.jpg",
      mobile: "/categories/homes.jpg",
    },
  ];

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
    setActive((previous) =>
      (previous + direction + images.length) % images.length
    );
  };

  const searchForm = (
    <Box
      component="form"
      onSubmit={onSearch}
      sx={{
        display: "flex",
        gap: 1,
        flexDirection: { xs: "column", sm: "row" },
        bgcolor: { sm: "#FFFFFF" },
        p: { sm: 0.75 },
        borderRadius: 2,
        maxWidth: 590,
        boxShadow: "0 14px 40px rgba(0,0,0,.13)",
      }}
    >
      <TextField
        fullWidth
        size="medium"
        placeholder="What are you looking for?"
        aria-label="Search marketplace"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon sx={{ color: "#667085" }} />
            </InputAdornment>
          ),
        }}
        sx={{
          bgcolor: "#FFFFFF",
          borderRadius: 1.5,
          "& fieldset": { border: { sm: "none" } },
        }}
      />

      <Button
        type="submit"
        variant="contained"
        startIcon={<SearchRoundedIcon />}
        sx={{
          bgcolor: GOLD,
          color: "#FFFFFF",
          px: 3,
          py: 1.4,
          fontWeight: 800,
          whiteSpace: "nowrap",
          textTransform: "none",
          borderRadius: 1.5,
          "&:hover": { bgcolor: "#936D33" },
        }}
      >
        Search Deals
      </Button>
    </Box>
  );

  return (
    <Box
      component="section"
      aria-label="Makutanoni marketplace"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      sx={{
        bgcolor: "#F7F4EF",
        overflow: "hidden",
      }}
    >
      {/* DESKTOP: cinematic hero */}
      <Box
        sx={{
          position: "relative",
          display: { xs: "none", md: "flex" },
          minHeight: compact ? 350 : 460,
          alignItems: "center",
          bgcolor: "#202020",
          overflow: "hidden",
        }}
      >
        {images.map((image, index) => (
          <Box
            key={image}
            aria-hidden="true"
            sx={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url("${slides[index].desktop}")`,
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
              backgroundPosition: "65% center",
              opacity: index === active ? 1 : 0,
              transition: "opacity 1000ms ease-in-out",
            }}
          />
        ))}

        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg,rgba(10,12,15,.88) 0%,rgba(10,12,15,.72) 30%,rgba(10,12,15,.24) 65%,rgba(10,12,15,.04) 100%)",
          }}
        />

        <Container
          maxWidth="lg"
          sx={{
            position: "relative",
            zIndex: 1,
            py: 8,
          }}
        >
          <Stack spacing={2.5} sx={{ maxWidth: 570 }}>
            <Typography
              sx={{
                color: "#E2C28B",
                fontWeight: 800,
                letterSpacing: 2.4,
                fontSize: 11,
              }}
            >
              MAKUTANONI MARKETPLACE
            </Typography>

            <Typography
              component="h1"
              sx={{
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: compact ? 46 : 58,
                letterSpacing: "-.045em",
                lineHeight: 1.08,
              }}
            >
              {slides[active].title}
            </Typography>

            <Typography
              sx={{
                color: "rgba(255,255,255,.88)",
                fontSize: 16,
                lineHeight: 1.8,
                maxWidth: 470,
              }}
            >
              {slides[active].subtitle}
            </Typography>

            {searchForm}
          </Stack>
        </Container>

        {images.length > 1 && (
          <Stack
            direction="row"
            spacing={1}
            sx={{
              position: "absolute",
              right: 35,
              bottom: 30,
              zIndex: 2,
            }}
          >
            <IconButton
              aria-label="Previous featured image"
              onClick={() => changeSlide(-1)}
              sx={{
                color: "#FFFFFF",
                bgcolor: "rgba(0,0,0,.45)",
                "&:hover": { bgcolor: "rgba(0,0,0,.7)" },
              }}
            >
              <ArrowBackIosNewRoundedIcon fontSize="small" />
            </IconButton>

            <IconButton
              aria-label="Next featured image"
              onClick={() => changeSlide(1)}
              sx={{
                color: "#FFFFFF",
                bgcolor: "rgba(0,0,0,.45)",
                "&:hover": { bgcolor: "rgba(0,0,0,.7)" },
              }}
            >
              <ArrowForwardIosRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        )}

        {images.length > 1 && (
          <Stack
            direction="row"
            spacing={0.8}
            sx={{
              position: "absolute",
              left: "50%",
              bottom: 35,
              transform: "translateX(-50%)",
              zIndex: 2,
            }}
          >
            {images.map((image, index) => (
              <Box
                key={image}
                sx={{
                  width: index === active ? 28 : 7,
                  height: 5,
                  borderRadius: 10,
                  bgcolor:
                    index === active
                      ? GOLD
                      : "rgba(255,255,255,.55)",
                  transition: "all .3s ease",
                }}
              />
            ))}
          </Stack>
        )}
      </Box>

      {/* MOBILE / TABLET: product image first */}
      <Box
          sx={{ display: { xs: "block", md: "none" } }}
          onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
          onTouchEnd={(event) => {
            if (touchStart === null) return;
            const distance = event.changedTouches[0].clientX - touchStart;
            if (Math.abs(distance) > 50) {
              changeSlide(distance < 0 ? 1 : -1);
            }
            setTouchStart(null);
          }}
        >
        <Box
          sx={{
            position: "relative",
            height: {
              xs: compact ? 235 : 290,
              sm: compact ? 330 : 390,
            },
            bgcolor: "#ECEAE5",
            overflow: "hidden",
          }}
        >
          {images.map((image, index) => (
            <Box
              key={image}
              aria-hidden="true"
              sx={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url("${slides[index].mobile}")`,
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: index === active ? 1 : 0,
                transition: "opacity 850ms ease-in-out",
              }}
            />
          ))}

          {images.length > 1 && (
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                position: "absolute",
                bottom: 15,
                left: "50%",
                transform: "translateX(-50%)",
                bgcolor: "rgba(255,255,255,.86)",
                borderRadius: 5,
                p: 1,
              }}
            >
              {images.map((image, index) => (
                <Box
                  key={image}
                  sx={{
                    width: index === active ? 22 : 6,
                    height: 5,
                    borderRadius: 5,
                    bgcolor: index === active ? GOLD : "#C7C7C7",
                    transition: "all .3s ease",
                  }}
                />
              ))}
            </Stack>
          )}
        </Box>

        <Container
          maxWidth="sm"
          sx={{
            py: 3,
          }}
        >
          <Stack spacing={2}>
            <Typography
              sx={{
                color: "#A17A3E",
                fontWeight: 800,
                fontSize: 10,
                letterSpacing: 2,
              }}
            >
              MAKUTANONI MARKETPLACE
            </Typography>

            <Typography
              component="h1"
              sx={{
                color: "#242424",
                fontSize: { xs: 27, sm: 34 },
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: "-.035em",
              }}
            >
              {slides[active].title}
            </Typography>

            {!compact && (
              <Typography
                sx={{
                  color: "#656565",
                  fontSize: 13,
                  lineHeight: 1.6,
                }}
              >
                {slides[active].subtitle}
              </Typography>
            )}

            {searchForm}
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}
