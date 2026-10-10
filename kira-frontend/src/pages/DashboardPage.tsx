// src/pages/DashboardPage.tsx
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "urql";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import Badge from "@mui/material/Badge";

import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";

const DEALER_DASHBOARD_QUERY = gql`
  query DealerDashboard {
    myDealerProfile {
      id
      dealershipName
      phone
      whatsapp
      emailPublic
      city
      region
      country
      bio
      isVerified
      createdAt
    }

    myListings {
      id
      status
      isFeatured
      viewsCount
      createdAt
    }

    myLeads {
      id
      createdAt
    }

    # ✅ NEW: drives the bell badge + can be used elsewhere on dashboard
    unreadLeadsCount
  }
`;

type Dealer = {
  id: string;
  dealershipName: string;
  phone: string;
  whatsapp: string;
  emailPublic: string;
  city: string;
  region: string;
  country: string;
  bio: string;
  isVerified: boolean;
  createdAt: string;
};

type Listing = {
  id: string;
  status: string;
  isFeatured: boolean;
  viewsCount: number;
  createdAt: string;
};

type Lead = {
  id: string;
  createdAt: string;
};

function StatCard(props: {
  title: string;
  value: string;
  helper?: string;
  icon: React.ReactNode;
  accentBg?: string;
}) {
  const { title, value, helper, icon, accentBg = "action.hover" } = props;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
        overflow: "hidden",
      }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: accentBg,
              color: "text.primary",
              flex: "0 0 auto",
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" color="text.secondary" noWrap>
              {title}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 950, lineHeight: 1.1 }}>
              {value}
            </Typography>
            {helper ? (
              <Typography variant="caption" color="text.secondary">
                {helper}
              </Typography>
            ) : null}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function QuickAction(props: {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  const { title, description, icon, onClick } = props;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
        transition: "transform 120ms ease, box-shadow 120ms ease",
        "&:hover": { transform: "translateY(-2px)", boxShadow: 2 },
      }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" spacing={2} alignItems="flex-start">
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: "action.hover",
              color: "text.primary",
              flex: "0 0 auto",
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 950 }} noWrap>
              {title}
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>

            <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1.5 }}>
              <Button
                size="small"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={onClick}
                sx={{ textTransform: "none", fontWeight: 850 }}
              >
                Open
              </Button>
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function safeNumber(n: unknown): number {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
}

export default function DashboardPage() {
  const navigate = useNavigate();

  const [{ data, fetching, error }] = useQuery<{
    myDealerProfile: Dealer | null;
    myListings: Listing[];
    myLeads: Lead[];
    unreadLeadsCount: number;
  }>({
    query: DEALER_DASHBOARD_QUERY,
    requestPolicy: "cache-and-network",
  });

  const dealer = data?.myDealerProfile ?? null;
  const listings = data?.myListings ?? [];
  const leads = data?.myLeads ?? [];
  const unreadLeadsCount = data?.unreadLeadsCount ?? 0;

  const totalListings = listings.length;
  const featuredCount = listings.reduce((sum, l) => sum + (l.isFeatured ? 1 : 0), 0);
  const totalViews = listings.reduce((sum, l) => sum + safeNumber(l.viewsCount), 0);
  const totalLeads = leads.length;

  const filled =
    (dealer?.dealershipName ? 1 : 0) +
    (dealer?.phone ? 1 : 0) +
    (dealer?.whatsapp ? 1 : 0) +
    (dealer?.emailPublic ? 1 : 0) +
    (dealer?.city ? 1 : 0) +
    (dealer?.region ? 1 : 0) +
    (dealer?.country ? 1 : 0) +
    (dealer?.bio ? 1 : 0);

  const profileCompletion = dealer ? Math.round((filled / 8) * 100) : 0;

  if (!fetching && !dealer) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 950 }}>
              Dealer profile required
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              You’re logged in, but your account doesn’t have a dealer profile yet.
            </Typography>

            {error ? (
              <Typography color="error" sx={{ mt: 1.5 }}>
                {error.message}
              </Typography>
            ) : null}

            <Stack direction="row" spacing={1.25} sx={{ mt: 3 }}>
              <Button
                variant="contained"
                startIcon={<AddCircleOutlineRoundedIcon />}
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
                onClick={() => navigate("/dealer/onboarding")}
              >
                Create Dealer Profile
              </Button>

              <Button
                variant="outlined"
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
                onClick={() => navigate("/")}
              >
                Back home
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    );
  }

  const dealerTitle = dealer?.dealershipName ? dealer.dealershipName : "Dealer";

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        alignItems={{ xs: "stretch", md: "center" }}
        justifyContent="space-between"
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6, lineHeight: 1.1 }}>
              {dealerTitle} Dashboard
            </Typography>

            <Chip
              size="small"
              label={fetching ? "Loading…" : dealer?.isVerified ? "Verified" : "Live"}
              color={fetching ? "default" : "success"}
              sx={{ fontWeight: 900 }}
            />

            {featuredCount > 0 ? <Chip size="small" label={`${featuredCount} featured`} color="warning" /> : null}

            {/* ✅ Optional: show a small chip when there are unread leads */}
            {unreadLeadsCount > 0 ? (
              <Chip size="small" label={`${unreadLeadsCount} new leads`} color="secondary" sx={{ fontWeight: 900 }} />
            ) : null}
          </Stack>

          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Manage listings, images, leads, and your profile — all in one place.
          </Typography>

          {error ? (
            <Typography color="error" sx={{ mt: 1 }}>
              {error.message}
            </Typography>
          ) : null}
        </Box>

        <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="flex-end">
          {/* ✅ Bell badge */}
          <Badge
            color="secondary"
            variant="dot"
            overlap="circular"
            invisible={unreadLeadsCount === 0}
          >
            <IconButton
              aria-label="notifications"
              onClick={() => navigate("/dealer/leads")}
              sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}
            >
              <NotificationsNoneRoundedIcon />
            </IconButton>
          </Badge>

          <Button
            variant="contained"
            size="large"
            startIcon={<AddCircleOutlineRoundedIcon />}
            sx={{
              textTransform: "none",
              fontWeight: 900,
              borderRadius: 2.5,
              px: 2,
              boxShadow: 0,
            }}
            onClick={() => navigate("/dealer/listings/new")}
          >
            New Listing
          </Button>
        </Stack>
      </Stack>

      {/* Stats row */}
      <Box
        sx={{
          display: "grid",
          gap: 2.25,
          mb: 2.25,
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
        }}
      >
        <StatCard
          title="My listings"
          value={fetching ? "…" : String(totalListings)}
          helper="Total inventory"
          accentBg="info.light"
          icon={<Inventory2OutlinedIcon />}
        />
        <StatCard
          title="My leads"
          value={fetching ? "…" : String(totalLeads)}
          helper={unreadLeadsCount > 0 ? `${unreadLeadsCount} unread` : "Total inquiries"}
          accentBg="warning.light"
          icon={<PeopleAltOutlinedIcon />}
        />
        <StatCard
          title="Total views"
          value={fetching ? "…" : totalViews.toLocaleString()}
          helper="All-time views"
          accentBg="primary.light"
          icon={<TrendingUpRoundedIcon />}
        />
        <StatCard
          title="Profile completion"
          value={fetching ? "…" : `${profileCompletion}%`}
          helper={dealer?.isVerified ? "Verified dealer" : "Complete your profile"}
          accentBg="success.light"
          icon={<TrendingUpRoundedIcon />}
        />
      </Box>

      {/* Main */}
      <Box
        sx={{
          display: "grid",
          gap: 2.25,
          gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" },
          alignItems: "start",
        }}
      >
        <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "flex-start", sm: "center" }}
              justifyContent="space-between"
              spacing={1}
            >
              <Box>
                <Typography sx={{ fontWeight: 950, fontSize: 18 }}>Quick actions</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                  Do the most common tasks in one click.
                </Typography>
              </Box>

              <Button
                variant="outlined"
                size="small"
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2 }}
                onClick={() => navigate("/dealer/settings")}
              >
                Settings
              </Button>
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
              }}
            >
              <QuickAction
                title="My Listings"
                description="Edit prices, mark featured, update status, and manage inventory."
                icon={<Inventory2OutlinedIcon />}
                onClick={() => navigate("/dealer/listings")}
              />
              <QuickAction
                title="Upload Images"
                description="Add high-quality photos to boost trust and conversion."
                icon={<CameraAltOutlinedIcon />}
                onClick={() => navigate("/dealer/images")}
              />
              <QuickAction
                title="Leads"
                description="Respond fast to inquiries to increase close rate."
                icon={<PeopleAltOutlinedIcon />}
                onClick={() => navigate("/dealer/leads")}
              />
              <QuickAction
                title="Dealer Profile"
                description="Update dealership info, verification, and contact details."
                icon={<PeopleAltOutlinedIcon />}
                onClick={() => navigate("/dealer/profile")}
              />
            </Box>

            <Divider sx={{ my: 2.5 }} />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.25}
              alignItems={{ xs: "stretch", sm: "center" }}
              justifyContent="space-between"
            >
              <Typography color="text.secondary">
                Featured listings: <b>{fetching ? "…" : featuredCount}</b>
              </Typography>

              <Button
                size="small"
                variant="outlined"
                endIcon={<ArrowForwardRoundedIcon />}
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2 }}
                onClick={() => navigate("/dealer/listings")}
              >
                Manage inventory
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Stack spacing={2.25}>
          <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography sx={{ fontWeight: 950, fontSize: 16 }}>Dealer profile</Typography>

                <Chip
                  size="small"
                  label={dealer?.isVerified ? "Verified" : "Not verified"}
                  color={dealer?.isVerified ? "success" : "warning"}
                  sx={{ fontWeight: 900 }}
                />
              </Stack>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                Keep your public contact details accurate for faster sales.
              </Typography>

              <LinearProgress
                variant="determinate"
                value={profileCompletion}
                sx={{ mt: 1.5, height: 10, borderRadius: 999 }}
              />

              <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
                <Chip size="small" label={dealer?.phone ? "Phone set" : "Phone missing"} variant="outlined" />
                <Chip size="small" label={dealer?.whatsapp ? "WhatsApp set" : "WhatsApp missing"} variant="outlined" />
                <Chip size="small" label={dealer?.emailPublic ? "Email set" : "Email missing"} variant="outlined" />
              </Stack>

              <Button
                fullWidth
                variant="contained"
                onClick={() => navigate("/dealer/profile")}
                sx={{
                  mt: 2,
                  textTransform: "none",
                  fontWeight: 950,
                  borderRadius: 2.5,
                  boxShadow: 0,
                }}
              >
                Edit profile
              </Button>
            </CardContent>
          </Card>

          <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography sx={{ fontWeight: 950, fontSize: 16 }}>Recent activity</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                A quick snapshot of performance.
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={1.5}>
                <Box>
                  <Typography sx={{ fontWeight: 850 }} noWrap>
                    Listings: {fetching ? "…" : totalListings}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Featured: {fetching ? "…" : featuredCount}
                  </Typography>
                </Box>

                <Box>
                  <Typography sx={{ fontWeight: 850 }} noWrap>
                    Leads: {fetching ? "…" : totalLeads}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Unread: {fetching ? "…" : unreadLeadsCount}
                  </Typography>
                </Box>
              </Stack>

              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate("/dealer/leads")}
                sx={{ mt: 2, textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
              >
                View leads
              </Button>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    </Container>
  );
}
