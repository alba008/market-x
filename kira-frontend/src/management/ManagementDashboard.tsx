import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import InvestorInquiriesPage from "./InvestorInquiriesPage";
import OpportunitiesManagementPage from "./OpportunitiesManagementPage";
import {
  Alert, Box, Button, Card, CardContent, Chip,
  CircularProgress, Container, Divider, Grid,
  Stack, Typography, Drawer, IconButton,
} from "@mui/material";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import BusinessCenterOutlinedIcon from "@mui/icons-material/BusinessCenterOutlined";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import { fetchManagementOverview, type ManagementOverview } from "./api";

const navy = "#142b40";
const gold = "#b58b35";

export default function ManagementDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("Overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<ManagementOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    fetchManagementOverview()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) {
          setData(null);
          setError(err instanceof Error ? err.message : "Unable to load dashboard.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reload]);

  const stats = data
    ? [
        ["Total Opportunities", data.opportunities.total],
        ["Published Opportunities", data.opportunities.published],
        ["Investor Inquiries", data.inquiries.total],
        ["New Inquiries", data.inquiries.new],
      ]
    : [];

  return (
    <Box
      sx={{
        display: "flex",
        height: "calc(100dvh - 120px)",
        minHeight: 400,
        overflow: "hidden",
        bgcolor: "#f5f7fa",
      }}
    >
      <Drawer
        anchor="left"
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: 280,
            maxWidth: "85vw",
            bgcolor: navy,
            color: "white",
            p: 3,
          },
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Box>
            <Typography sx={{ color: "#e1c47e", fontWeight: 900, letterSpacing: 2 }}>
              MAKUTANONI
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              Management Office
            </Typography>
          </Box>

          <IconButton
            aria-label="Close management navigation"
            onClick={() => setMobileNavOpen(false)}
            sx={{ color: "white" }}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </Stack>

        <Divider sx={{ borderColor: "rgba(255,255,255,.15)", my: 3 }} />

        {[
          [<DashboardOutlinedIcon />, "Overview"],
          [<PeopleOutlineIcon />, "Investor Inquiries"],
          [<BusinessCenterOutlinedIcon />, "Opportunities"],
          [<SecurityOutlinedIcon />, "Access Control"],
        ].map(([icon, label]) => (
          <Stack
            key={String(label)}
            component="button"
            type="button"
            onClick={() => {
              setActiveSection(String(label));
              setMobileNavOpen(false);
            }}
            direction="row"
            spacing={2}
            alignItems="center"
            sx={{
              py: 1.6,
              px: 1,
              width: "100%",
              color: label === activeSection ? "#e1c47e" : "#d5dce4",
              bgcolor: label === activeSection
                ? "rgba(255,255,255,.08)"
                : "transparent",
              border: 0,
              borderRadius: 1,
              cursor: "pointer",
              textAlign: "left",
              fontFamily: "inherit",
              "&:hover": { bgcolor: "rgba(255,255,255,.12)" },
            }}
          >
            {icon}
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
          </Stack>
        ))}

        <Button
          startIcon={<ArrowBackOutlinedIcon />}
          onClick={() => {
            setMobileNavOpen(false);
            navigate("/");
          }}
          sx={{ mt: 4, color: "#e1c47e" }}
        >
          Back to Marketplace
        </Button>
      </Drawer>

      <Box
        component="aside"
        sx={{
          width: 252,
          flexShrink: 0,
          bgcolor: navy,
          height: "100%",
          overflowY: "auto",
          position: "sticky",
          top: 0,
          color: "white",
          p: 3,
          display: { xs: "none", md: "block" },
        }}
      >
        <Typography sx={{ color: "#e1c47e", fontWeight: 900, letterSpacing: 2 }}>
          MAKUTANONI
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
          Management Office
        </Typography>

        <Divider sx={{ borderColor: "rgba(255,255,255,.15)", my: 3 }} />

        {[
          [<DashboardOutlinedIcon />, "Overview"],
          [<PeopleOutlineIcon />, "Investor Inquiries"],
          [<BusinessCenterOutlinedIcon />, "Opportunities"],
          [<SecurityOutlinedIcon />, "Access Control"],
        ].map(([icon, label]) => (
          <Stack
            key={String(label)}
            component="button"
            type="button"
            onClick={() => setActiveSection(String(label))}
            direction="row"
            spacing={2}
            alignItems="center"
            sx={{
              py: 1.6,
              color: label === activeSection ? "#e1c47e" : "#d5dce4",
              bgcolor: label === activeSection ? "rgba(255,255,255,.08)" : "transparent",
              border: 0,
              borderRadius: 1,
              width: "100%",
              cursor: "pointer",
              textAlign: "left",
              fontFamily: "inherit",
              px: 1,
              "&:hover": { bgcolor: "rgba(255,255,255,.12)" },
            }}
          >
            {icon}
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {label}
            </Typography>
          </Stack>
        ))}

        <Button
          startIcon={<ArrowBackOutlinedIcon />}
          onClick={() => navigate("/")}
          sx={{ mt: 4, color: "#e1c47e" }}
        >
          Back to Marketplace
        </Button>
      </Box>

      <Container
        maxWidth="xl"
        sx={{
          py: { xs: 3, md: 5 },
          flex: 1,
          minWidth: 0,
          height: "100%",
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{ display: { xs: "flex", md: "none" }, mb: 3 }}
        >
          <IconButton
            aria-label="Open management navigation"
            onClick={() => setMobileNavOpen(true)}
            sx={{ color: navy, border: "1px solid #dce3ea" }}
          >
            <MenuOutlinedIcon />
          </IconButton>
          <Typography fontWeight={800} sx={{ color: navy }}>
            {activeSection}
          </Typography>
        </Stack>

        {activeSection === "Investor Inquiries" ? (
          <InvestorInquiriesPage />
        ) : activeSection === "Opportunities" ? (
          <OpportunitiesManagementPage />
        ) : activeSection !== "Overview" ? (
          <Alert severity="info">
            {activeSection} management is coming next.
          </Alert>
        ) : (
          <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          mb={4}
        >
          <Box>
            <Typography variant="overline" sx={{ color: gold, fontWeight: 800 }}>
              Executive Overview
            </Typography>
            <Typography variant="h4" sx={{ color: navy, fontWeight: 900 }}>
              Management Dashboard
            </Typography>
            <Typography color="text.secondary">
              Opportunities, investor activity, and business pipeline
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            onClick={() => setReload((n) => n + 1)}
            disabled={loading}
          >
            Refresh
          </Button>
        </Stack>

        {loading && (
          <Stack alignItems="center" py={8}>
            <CircularProgress />
            <Typography mt={2}>Loading management data...</Typography>
          </Stack>
        )}

        {!loading && error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {!loading && data && (
          <>
            <Grid container spacing={2.5}>
              {stats.map(([label, value]) => (
                <Grid key={String(label)} size={{ xs: 12, sm: 6, lg: 3 }}>
                  <Card sx={{ borderRadius: 3, boxShadow: "0 5px 22px #152d4010" }}>
                    <CardContent sx={{ p: 3 }}>
                      <Typography color="text.secondary" variant="body2">
                        {label}
                      </Typography>
                      <Typography variant="h3" sx={{ fontWeight: 900, color: navy, mt: 1 }}>
                        {value}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Card sx={{ mt: 4, borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={2}
                >
                  <Typography variant="h6" fontWeight={800}>
                    Recent Investor Inquiries
                  </Typography>
                  <Chip
                    label={`${data.inquiries.under_review} under review`}
                    size="small"
                    sx={{ bgcolor: "#f7efd9", color: "#795b17" }}
                  />
                </Stack>

                <Divider sx={{ mb: 2 }} />

                {data.recent_inquiries.length === 0 ? (
                  <Typography color="text.secondary">
                    No investor inquiries received yet.
                  </Typography>
                ) : (
                  <Stack spacing={2}>
                    {data.recent_inquiries.map((inquiry) => (
                      <Box
                        key={inquiry.id}
                        sx={{
                          p: 2,
                          border: "1px solid #e5eaf0",
                          borderRadius: 2,
                        }}
                      >
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          justifyContent="space-between"
                          spacing={1}
                        >
                          <Box>
                            <Typography fontWeight={700}>{inquiry.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {inquiry.organization || "Individual investor"}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 1 }}>
                              {inquiry.opportunity_reference} · {inquiry.opportunity_title}
                            </Typography>
                          </Box>
                          <Chip
                            label={inquiry.status.replaceAll("_", " ")}
                            size="small"
                            variant="outlined"
                          />
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </>
        )}
          </>
        )}
      </Container>
    </Box>
  );
}
