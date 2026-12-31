// MAKUTANONI_ROUTE_AUTHORIZATION_V1
// MAKUTANONI_PRIVATE_ROUTES_V1
import SellerAccessGate from "./components/SellerAccessGate";
import RequireAuth from "./components/RequireAuth";
import ManagementAccessGate from "./components/ManagementAccessGate";
// src/App.tsx

import DealerSellStudioPage from "./pages/dealer/DealerSellStudioPage";
import { Box } from "@mui/material";
import { Routes, Route, Navigate } from "react-router-dom";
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
import VerifyEmailPage from "./pages/VerifyEmailPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

import DealerListingsPage from "./pages/dealer/DealerListingsPage";
import DealerPostListingsPage from "./pages/dealer/DealerPostListingPage";
import DealerListingEditPage from "./pages/dealer/DealerListingEditPage";
import DealerLeadsPage from "./pages/dealer/DealerLeadsPage";
import DealerImagesPage from "./pages/dealer/DealerImagesPage";
import DealerProfilePage from "./pages/dealer/DealerProfilePage";
import DealerAccountPage from "./pages/dealer/DealerAccountPage";
import DealerOnboardingPage from "./pages/dealer/DealerOnboardingPage";

import BlogIndexPage from "./pages/BlogIndexPage";
import BlogPostPage from "./pages/BlogPostPage";

import DealerNotificationsPage from "./pages/dealer/DealerNotificationsPage";
import DealerSettingsPage from "./pages/dealer/DealerSettingsPage";

import ListingsPage from "./pages/ListingsPage";
import OpportunitiesPage from "./pages/OpportunitiesPage";
import OpportunityDetailPage from "./pages/OpportunityDetailPage";
import ManagementDashboard from "./management/ManagementDashboard";


// MAKUTANONI_MOBILE_NAVIGATION_INTEGRATION_V1
import MobileBottomNavigation, {
  MobileNavigationSpacer,
} from "./components/MobileBottomNavigation";

export default function App() {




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
          <Route path="/management" element={<RequireAuth><ManagementAccessGate><ManagementDashboard /></ManagementAccessGate></RequireAuth>} />

          <Route path="/explore" element={<Navigate to="/marketplace" replace />} />

          <Route path="/listings" element={<Navigate to="/marketplace" replace />} />

          {/* LISTING DETAIL */}
          <Route path="/listing/:id" element={<ListingDetailPage />} />

          {/* DEALER */}
          <Route
            path="/dealer/listings"
            element={<RequireAuth><SellerAccessGate><DealerListingsPage /></SellerAccessGate></RequireAuth>}
          />


            {/* SELL STUDIO PREVIEW */}
            <Route
              path="/dealer/sell-studio"
              element={
                <SellerAccessGate>
                  <DealerSellStudioPage />
                </SellerAccessGate>
              }
            />
<Route
            path="/dealer/listings/new"
            element={<RequireAuth><SellerAccessGate><DealerPostListingsPage /></SellerAccessGate></RequireAuth>}
          />

          <Route
            path="/dealer/listings/:id/edit"
            element={<RequireAuth><SellerAccessGate><DealerListingEditPage /></SellerAccessGate></RequireAuth>}
          />

          <Route
            path="/dealer/leads"
            element={<RequireAuth><SellerAccessGate><DealerLeadsPage /></SellerAccessGate></RequireAuth>}
          />

          <Route
            path="/dealer/images"
            element={<RequireAuth><SellerAccessGate><DealerImagesPage /></SellerAccessGate></RequireAuth>}
          />

          <Route
            path="/dealer/account"
            element={<RequireAuth><DealerAccountPage /></RequireAuth>}
          />

          <Route
            path="/dealer/profile"
            element={<RequireAuth><DealerProfilePage /></RequireAuth>}
          />

          <Route
            path="/dealer/onboarding"
            element={<RequireAuth><DealerOnboardingPage /></RequireAuth>}
          />

          {/* DASHBOARD EXTRA */}
          <Route
            path="/dealer/notifications"
            element={<RequireAuth><DealerNotificationsPage /></RequireAuth>}
          />

          <Route
            path="/dealer/settings"
            element={<RequireAuth><DealerSettingsPage /></RequireAuth>}
          />

          {/* AUTH */}
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/forgot-password"
            element={<ForgotPasswordPage />}
          />

          <Route
            path="/verify-email"
            element={<VerifyEmailPage />}
          />

          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />

          <Route
            path="/reset-password/:token"
            element={<ResetPassword />}
          />

          {/* DASHBOARD */}
          <Route
            path="/dashboard"
            element={<RequireAuth><DashboardPage /></RequireAuth>}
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
      {/* RESPONSIVE FOOTER */}
      {/* ========================= */}

      <Footer />

      {/* MOBILE NAVIGATION */}
      <MobileBottomNavigation />
      <MobileNavigationSpacer />

    </Box>
  );
}