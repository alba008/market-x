import { Link as RouterLink } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

type Opportunity = {
  reference: string;
  title: string;
  slug: string;
  sector: string;
  opportunity_type: string;
  country: string;
  region: string;
  public_summary: string;
  public_description: string;
};

const SECTORS: Record<string, string> = {
  minerals: "Minerals & Mining",
  energy: "Energy",
  agriculture: "Agriculture",
  real_estate: "Real Estate Development",
  industrial: "Industrial Assets",
  other: "Other",
};

function apiOrigin() {
  const env = import.meta.env;
  const explicit =
    env.VITE_API_BASE_URL ||
    env.VITE_API_URL ||
    env.VITE_BACKEND_URL ||
    "";

  if (explicit) {
    return explicit.replace(/\/graphql\/?$/, "").replace(/\/+$/, "");
  }

  const graphql = env.VITE_GRAPHQL_URL || env.VITE_GQL_URL || "";
  if (graphql) {
    return graphql.replace(/\/graphql\/?$/, "").replace(/\/+$/, "");
  }

  return "";
}

const HERO_IMAGES = [
  "/images/opportunities/nyc-skyline.png",
  "/images/opportunities/mining.jpg",
  "/images/opportunities/industrial.png",
];

export default function OpportunitiesPage() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [items, setItems] = useState<Opportunity[]>([]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;

    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_IMAGES.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);
  const [sector, setSector] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `${apiOrigin()}/api/opportunities/`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load opportunities.");
        }

        const data = await response.json();

        if (!Array.isArray(data.results)) {
          throw new Error("Unexpected API response.");
        }

        setItems(data.results);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Unable to load opportunities."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  const filtered = useMemo(
    () =>
      sector === "all"
        ? items
        : items.filter((item) => item.sector === sector),
    [items, sector]
  );

  return (
    <Box sx={{ background: "#f8fafc", minHeight: "80vh", pb: 10 }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          minHeight: { xs: 430, sm: 480, md: 540 },
          py: { xs: 8, md: 12 },
          backgroundColor: "#12263a",
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(8, 24, 43, 0.93) 0%,
              rgba(8, 24, 43, 0.78) 40%,
              rgba(8, 24, 43, 0.32) 100%
            ),
            url("${HERO_IMAGES[heroIndex]}")
          `,
          backgroundSize: "cover",
          backgroundPosition: { xs: "58% center", md: "center 48%" },
          backgroundRepeat: "no-repeat",
          color: "white",
          "&::after": {
            content: '""',
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 5,
            background:
              "linear-gradient(90deg, #b8860b, #e4bd66, transparent)",
          },
        }}
      >
        <Container maxWidth="lg">
          <Chip
            label="MAKUTANONI OPPORTUNITIES"
            sx={{
              mb: 3,
              color: "#fff",
              background: "rgba(255,255,255,.14)",
            }}
          />

          <Typography
            variant="h2"
            fontWeight={800}
            sx={{ maxWidth: 780, fontSize: { xs: 36, md: 58 } }}
          >
            Discover opportunities.
            <Box component="span" sx={{ color: "#e4bd66" }}>
              {" "}Connect with confidence.
            </Box>
          </Typography>

          <Typography
            sx={{ mt: 3, maxWidth: 680, opacity: 0.88, fontSize: 18 }}
          >
            Explore mineral, industrial, agricultural, and commercial
            opportunities through a professionally managed introduction process.
          </Typography>

          <Typography sx={{ mt: 3, opacity: 0.7, fontSize: 13 }}>
            Project information is preliminary and subject to independent
            verification. No investment return is guaranteed.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: 6 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          gap={2}
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography variant="h4" fontWeight={800}>
              Explore Opportunities
            </Typography>
            <Typography color="text.secondary">
              Browse opportunities currently available for public review.
            </Typography>
          </Box>

          <TextField
            select
            label="Sector"
            value={sector}
            onChange={(event) => setSector(event.target.value)}
            size="small"
            sx={{ minWidth: 230, background: "white" }}
          >
            <MenuItem value="all">All sectors</MenuItem>
            {Object.entries(SECTORS).map(([key, label]) => (
              <MenuItem key={key} value={key}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {loading ? (
          <Box sx={{ py: 10, textAlign: "center" }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : filtered.length === 0 ? (
          <Card variant="outlined" sx={{ borderRadius: 4 }}>
            <CardContent sx={{ textAlign: "center", py: 9 }}>
              <Typography variant="h5" fontWeight={700}>
                Opportunities are being prepared
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 2 }}>
                There are currently no public opportunities in this category.
                Please check back as new opportunities become available.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, 1fr)",
                lg: "repeat(3, 1fr)",
              },
              gap: 3,
            }}
          >
            {filtered.map((item) => (
              <Card
                key={item.reference}
                variant="outlined"
                sx={{ borderRadius: 4, height: "100%" }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Chip
                    size="small"
                    label={SECTORS[item.sector] || item.sector}
                    sx={{ mb: 2 }}
                  />

                  <Typography variant="h6" fontWeight={800}>
                    {item.title}
                  </Typography>

                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {[item.region, item.country].filter(Boolean).join(", ")}
                  </Typography>

                  <Typography sx={{ mt: 2, mb: 3 }}>
                    {item.public_summary}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Reference: {item.reference}
                  </Typography>

                  <Box sx={{ mt: 3 }}>
                    <Button
                      component={RouterLink}
                      to={`/opportunities/${encodeURIComponent(item.slug)}`}
                      variant="outlined"
                    >
                      View Opportunity
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Container>
    </Box>
  );
}
