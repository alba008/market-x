// src/App.tsx

import DealerSellStudioPage from "./pages/dealer/DealerSellStudioPage";
import { Box, Typography } from "@mui/material";
import { Routes, Route, Navigate, Link as RouterLink } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
// HEADER + FOOTER
import AppHeader from "./components/AppHeader";
import Footer from "./components/Footer";

// PAGES
import ListingDetailPage from "./pages/ListingDetailPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";

import MarketplaceLanding from "./pages/MarketplaceLanding";
import ContactPage from "./pages/ContactPage";
import RegisterPage from "./pages/RegisterPage";
import ResetPassword from "./pages/ResetPassword";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

import DealerListingsPage from "./pages/dealer/DealerListingsPage";
import DealerPostListingsPage from "./pages/dealer/DealerPostListingPage";
import DealerListingEditPage from "./pages/dealer/DealerListingEditPage";
import DealerLeadsPage from "./pages/dealer/DealerLeadsPage";
import DealerImagesPage from "./pages/dealer/DealerImagesPage";
import DealerProfilePage from "./pages/dealer/DealerProfilePage";
import DealerOnboardingPage from "./pages/dealer/DealerOnboardingPage";

import BlogIndexPage from "./pages/BlogIndexPage";
import BlogPostPage from "./pages/BlogPostPage";

import DealerNotificationsPage from "./pages/dealer/DealerNotificationsPage";
import DealerSettingsPage from "./pages/dealer/DealerSettingsPage";

import ListingsPage from "./pages/ListingsPage";
import OpportunitiesPage from "./pages/OpportunitiesPage";
import OpportunityDetailPage from "./pages/OpportunityDetailPage";
import ManagementDashboard from "./management/ManagementDashboard";
import { useManagementAccess } from "./management/useManagementAccess";

// MOBILE FOOTER ICONS
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import TravelExploreRoundedIcon from "@mui/icons-material/TravelExploreRounded";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";

export default function App() {

  const { user } = useAuth();
  const { isManagement, loading: managementLoading } = useManagementAccess();


  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* HEADER */}
      <AppHeader />

      {/* MAIN CONTENT */}
      <Box
        component="main"
        sx={{
          flex: 1,
          width: "100%",
        }}
      >
        <Routes>
          {/* HOME */}
          <Route path="/" element={<MarketplaceLanding />} />

          {/* MARKETPLACE */}
          <Route path="/marketplace" element={<ListingsPage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route path="/opportunities/:slug" element={<OpportunityDetailPage />} />
          <Route path="/management" element={<ManagementDashboard />} />

          <Route path="/explore" element={<Navigate to="/marketplace" replace />} />

          <Route path="/listings" element={<Navigate to="/marketplace" replace />} />

          {/* LISTING DETAIL */}
          <Route path="/listing/:id" element={<ListingDetailPage />} />

          {/* DEALER */}
          <Route
            path="/dealer/listings"
            element={<DealerListingsPage />}
          />


            {/* SELL STUDIO PREVIEW */}
            <Route
              path="/dealer/sell-studio"
              element={<DealerSellStudioPage />}
            />
<Route
            path="/dealer/listings/new"
            element={<DealerPostListingsPage />}
          />

          <Route
            path="/dealer/listings/:id/edit"
            element={<DealerListingEditPage />}
          />

          <Route
            path="/dealer/leads"
            element={<DealerLeadsPage />}
          />

          <Route
            path="/dealer/images"
            element={<DealerImagesPage />}
          />

          <Route
            path="/dealer/profile"
            element={<DealerProfilePage />}
          />

          <Route
            path="/dealer/onboarding"
            element={<DealerOnboardingPage />}
          />

          {/* DASHBOARD EXTRA */}
          <Route
            path="/dealer/notifications"
            element={<DealerNotificationsPage />}
          />

          <Route
            path="/dealer/settings"
            element={<DealerSettingsPage />}
          />

          {/* AUTH */}
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />

          <Route
            path="/reset-password/:token"
            element={<ResetPassword />}
          />

          {/* DASHBOARD */}
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          {/* BLOG */}
          <Route path="/blog" element={<BlogIndexPage />} />

          <Route
            path="/blog/:slug"
            element={<BlogPostPage />}
          />

          {/* CONTACT */}
          <Route path="/contact" element={<ContactPage />} />
        </Routes>
      </Box>

      {/* ========================= */}
      {/* DESKTOP FOOTER */}
      {/* ========================= */}

      <Box
  sx={{
    display: { xs: "none", md: "block" },

    position: "relative",

    zIndex: 20,

    backgroundColor: "#FAFAFA",

    borderTop:
      "1px solid rgba(255,255,255,0.06)",

    boxShadow: "none",

    overflow: "hidden",

    "&::before": {
      content: '""',

      position: "absolute",

      top: 0,
      left: 0,
      right: 0,

      height: 1,

      background:
        "rgba(255,255,255,0.05)",

      zIndex: 1,
    },
  }}
>
  <Footer />
</Box>

      {/* ========================= */}
      {/* MOBILE BOTTOM NAV */}
      {/* ========================= */}

      <Box
        sx={{
          display: { xs: "flex", md: "none" },

          position: "fixed",
          bottom: 0,
          left: 0,

          width: "100%",
          height: 70,

          zIndex: 2000,

          backdropFilter: "blur(20px)",

          background: "rgba(0,0,0,0.92)",

          borderTop: "1px solid rgba(255,255,255,0.08)",

          alignItems: "center",
          justifyContent: "space-around",

          px: 1.5,
        }}
      >
        {[
          {
            label: "Home",
            path: "/",
            icon: <HomeRoundedIcon />,
          },

          {
            label: "Explore",
            path: "/marketplace",
            icon: <TravelExploreRoundedIcon />,
          },

          {
            label: "Sell",
            path: user ? "/dealer/sell-studio" : "/login",
            icon: <AddCircleRoundedIcon />,
          },

          {
            label: "Blog",
            path: "/blog",
            icon: <ArticleRoundedIcon />,
          },

          {
            label: user ? "Dashboard" : "Login",
            path: user ? (isManagement ? "/management" : "/dashboard") : "/login",
            disabled: Boolean(user && managementLoading),
            icon: <PersonRoundedIcon />,
          },
        ].map((item) => (
          <Box
            key={item.label}
            component={item.disabled ? "div" : RouterLink}
            to={item.disabled ? undefined : item.path}
            aria-disabled={item.disabled || undefined}
            sx={{
              display: "flex",
              flexDirection: "column",

              alignItems: "center",
              justifyContent: "center",

              textDecoration: "none",

              color: "rgba(255,255,255,0.75)",

              transition: "all 0.2s ease",
              opacity: item.disabled ? 0.45 : 1,
              pointerEvents: item.disabled ? "none" : "auto",

              "&:hover": {
                color: "#fff",
                transform: "translateY(-2px)",
              },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",

                mb: 0.3,

                "& svg": {
                  fontSize: 28,
                },
              }}
            >
              {item.icon}
            </Box>

            <Typography
              sx={{
                fontSize: "0.70rem",
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              {item.label}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* MOBILE SPACING */}
      <Box
        sx={{
          display: { xs: "block", md: "none" },
          height: 70,
        }}
      />
    </Box>
  );
}