import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import OpportunityInquiryForm from "./OpportunityInquiryForm";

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
  real_estate: "Real Estate",
  industrial: "Industrial Assets",
  other: "Other",
};

function apiOrigin() {
  const env = import.meta.env;

  const base =
    env.VITE_API_BASE_URL ||
    env.VITE_API_URL ||
    env.VITE_BACKEND_URL ||
    env.VITE_GRAPHQL_URL ||
    env.VITE_GQL_URL ||
    "";

  return base.replace(/\/graphql\/?$/, "").replace(/\/+$/, "");
}

export default function OpportunityDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");
      setNotFound(false);
      setProject(null);

      try {
        const response = await fetch(
          `${apiOrigin()}/api/opportunities/${encodeURIComponent(slug || "")}/`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          setNotFound(true);
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load this opportunity.");
        }

        const data: Opportunity = await response.json();
        setProject(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load this opportunity."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => controller.abort();
  }, [slug]);

  return (
    <Box sx={{ background: "#f7f9fc", minHeight: "80vh", pb: 10 }}>
      {loading ? (
        <Box sx={{ textAlign: "center", py: 15 }}>
          <CircularProgress />
        </Box>
      ) : notFound ? (
        <Container maxWidth="md" sx={{ py: 12 }}>
          <Typography variant="h4" fontWeight={800}>
            Opportunity not available
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2, mb: 4 }}>
            This opportunity is unavailable for public review.
          </Typography>
          <Button component={RouterLink} to="/opportunities">
            Back to Opportunities
          </Button>
        </Container>
      ) : error || !project ? (
        <Container maxWidth="md" sx={{ py: 10 }}>
          <Alert severity="error">
            {error || "Unable to load this opportunity."}
          </Alert>
        </Container>
      ) : (
        <>
          <Box
            sx={{
              backgroundColor: "#102b3d",
              backgroundImage: project.sector === "minerals"
                ? 'linear-gradient(90deg, rgba(8,24,43,.93), rgba(8,24,43,.42)), url("/images/opportunities/mining.jpg")'
                : project.sector === "industrial"
                  ? 'linear-gradient(90deg, rgba(8,24,43,.93), rgba(8,24,43,.42)), url("/images/opportunities/industrial.png")'
                  : "linear-gradient(135deg, #102b3d, #234d62)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              minHeight: { xs: 440, md: 520 },
              display: "flex",
              alignItems: "center",
              color: "white",
              py: { xs: 7, md: 10 },
            }}
          >
            <Container maxWidth="lg">
              <Button
                component={RouterLink}
                to="/opportunities"
                startIcon={<ArrowBackRoundedIcon />}
                sx={{ color: "#e9bd63", mb: 4 }}
              >
                All Opportunities
              </Button>

              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip
                  label={SECTORS[project.sector] || project.sector}
                  sx={{ color: "white", bgcolor: "rgba(255,255,255,.16)" }}
                />
                <Chip
                  label={project.opportunity_type.replace(/_/g, " ")}
                  sx={{ color: "white", bgcolor: "rgba(255,255,255,.16)" }}
                />
              </Stack>

              <Typography
                variant="h2"
                fontWeight={800}
                sx={{
                  mt: 3,
                  maxWidth: 850,
                  fontSize: { xs: 36, md: 58 },
                }}
              >
                {project.title}
              </Typography>

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ mt: 3, color: "#e9bd63" }}
              >
                <PlaceOutlinedIcon />
                <Typography>
                  {[project.region, project.country]
                    .filter(Boolean)
                    .join(", ")}
                </Typography>
              </Stack>

              <Typography sx={{ mt: 3, maxWidth: 750, opacity: 0.85 }}>
                {project.public_summary}
              </Typography>

              <Typography sx={{ mt: 3, fontSize: 13, opacity: 0.7 }}>
                Opportunity Reference: {project.reference}
              </Typography>
            </Container>
          </Box>

          <Container maxWidth="lg" sx={{ mt: 6 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "minmax(0, 2fr) minmax(280px, 1fr)" },
                gap: 4,
                alignItems: "start",
              }}
            >
              <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4 }}>
                <Typography variant="h4" fontWeight={800}>
                  Project Overview
                </Typography>

                <Divider sx={{ my: 3 }} />

                <Typography
                  sx={{
                    whiteSpace: "pre-line",
                    lineHeight: 1.9,
                    color: "#475569",
                  }}
                >
                  {project.public_description}
                </Typography>

                <Divider sx={{ my: 4 }} />

                <Stack direction="row" spacing={2} alignItems="center">
                  <VerifiedUserOutlinedIcon color="primary" />
                  <Box>
                    <Typography fontWeight={700}>
                      Independent due diligence required
                    </Typography>
                    <Typography color="text.secondary" variant="body2">
                      Project claims, ownership, licensing, financial
                      information, and supporting documents should be
                      independently verified.
                    </Typography>
                  </Box>
                </Stack>
              </Paper>

              <Paper
                sx={{
                  p: 4,
                  borderRadius: 4,
                  border: "1px solid #e2e8f0",
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <LockOutlinedIcon sx={{ color: "#b8860b" }} />
                  <Typography variant="h6" fontWeight={800}>
                    Investor Information
                  </Typography>
                </Stack>

                <Typography color="text.secondary" sx={{ mt: 2 }}>
                  Additional project information may be made available
                  following an inquiry, qualification review, and any
                  applicable confidentiality requirements.
                </Typography>

                <Divider sx={{ my: 3 }} />

                <Typography variant="body2" sx={{ mb: 3 }}>
                  Information access is managed through Makutanoni.
                  Submission of an inquiry does not guarantee access
                  or establish an investment relationship.
                </Typography>

                <OpportunityInquiryForm
                  key={project.slug}
                  slug={project.slug}
                  apiBase={apiOrigin()}
                />

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 2 }}
                >
                  Confidential documents and private contacts are not
                  displayed publicly.
                </Typography>
              </Paper>
            </Box>
          </Container>
        </>
      )}
    </Box>
  );
}
