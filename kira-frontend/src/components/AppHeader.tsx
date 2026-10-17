// src/components/AppHeader.tsx
import { useEffect, useMemo, useState } from "react";
import "@fontsource/dancing-script/700.css";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";

import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Button,
  IconButton,
  Drawer,
  Stack,
  Divider,
  Menu,
  MenuItem,
  Avatar,
  Tooltip,
  ListItemIcon,
} from "@mui/material";

import Badge from "@mui/material/Badge";
import MailIcon from "@mui/icons-material/Mail";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import MailRoundedIcon from "@mui/icons-material/MailRounded";

import { useQuery } from "urql";
import { UNREAD_LEADS_COUNT_QUERY } from "../graphql/leads";
import { useAuth } from "../contexts/AuthContext";
import { useManagementAccess } from "../management/useManagementAccess";

const BRAND = "makutanoni";
const GOLD = "#171717";
const TEXT = "#171717";
const DIM = "#64748B";

export default function AppHeader() {
  const nav = useNavigate();
  const loc = useLocation();

  const { isAuthed, user, logout } = useAuth();
  const { isManagement, loading: managementLoading } = useManagementAccess();
  const dashboardPath = isManagement ? "/management" : "/dashboard";

  const goDashboard = () => {
    if (managementLoading) return;
    closeMenus();
    nav(dashboardPath);
  };


  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  // ✅ Add Blog here so it shows on desktop AND mobile
  const links = useMemo(
    () => [
      { label: "Home", to: "/" },
      { label: "Marketplace", to: "/marketplace" },
      { label: "Opportunities", to: "/opportunities" },
      { label: "Blog", to: "/blog" }, // ✅ NEW
      { label: "Contact", to: "/contact" },
    ],
    []
  );

  const displayName = (user?.username || "Account").trim();

  // ✅ Only run unread query when authed; avoids "Authentication required."
  const [{ data: unreadData }, reexecUnread] = useQuery({
    query: UNREAD_LEADS_COUNT_QUERY,
    requestPolicy: "network-only",
    pause: !isAuthed,
  });

  // ✅ REAL unread count from backend
  const unreadCount = unreadData?.unreadLeadsCount ?? 0;

  // ✅ Poll every 20s while logged in so dot updates live
  useEffect(() => {
    if (!isAuthed) return;
    const t = window.setInterval(() => {
      reexecUnread({ requestPolicy: "network-only" });
    }, 20_000);
    return () => window.clearInterval(t);
  }, [isAuthed, reexecUnread]);

  const closeMenus = () => {
    setMenuAnchor(null);
    setDrawerOpen(false);
  };

  const goAuth = (mode: "login" | "register", nextPath: string) => {
    const next = encodeURIComponent(nextPath);
    closeMenus();
    nav(`/${mode}?next=${next}`);
  };

  // ✅ Single source of truth for "Post listing" route
  const POST_LISTING_ROUTE = "/dealer/listings/new";

  const goPostListing = () => {
    if (!isAuthed) return goAuth("login", POST_LISTING_ROUTE);
    closeMenus();
    nav(POST_LISTING_ROUTE);
  };

  const handleLogout = async () => {
    await logout();
    closeMenus();
    nav("/login");
  };

  const PostListingCTA = (
    <Button
      onClick={goPostListing}
      startIcon={<AddCircleRoundedIcon />}
      variant="contained"
      sx={{
        bgcolor: GOLD,
        color: "#FFFFFF",
        fontWeight: 950,
        textTransform: "none",
        borderRadius: 999,
        px: 2,
        boxShadow: "none",
        "&:hover": { bgcolor: "#D9B35C" },
      }}
    >
      Add listing
    </Button>
  );

  const AuthAreaDesktop = (
    <Stack direction="row" spacing={1} alignItems="center">
      {!isAuthed ? (
        <>
          <Button
            onClick={() => goAuth("login", loc.pathname)}
            variant="outlined"
            sx={{
              color: TEXT,
              borderColor: "#D9DEE6",
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 999,
              px: 2,
              "&:hover": { borderColor: "rgba(201,162,77,0.45)" },
            }}
          >
            Sign in
          </Button>

          <Button
            onClick={() => goAuth("register", loc.pathname)}
            variant="contained"
            sx={{
              bgcolor: "#F8F9FA",
              color: TEXT,
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 999,
              px: 2,
              boxShadow: "none",
              border: "1px solid #E5E7EB",
              "&:hover": { borderColor: "rgba(201,162,77,0.45)" },
            }}
          >
            Sign up
          </Button>

          {PostListingCTA}
        </>
      ) : (
        <>
          {PostListingCTA}

          <Tooltip title="Account">
            <Button
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              sx={{
                textTransform: "none",
                borderRadius: 999,
                px: 1,
                py: 0.6,
                border: "1px solid #E5E7EB",
                bgcolor: "#F8F9FA",
                color: TEXT,
                fontWeight: 900,
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                "&:hover": { borderColor: "rgba(201,162,77,0.45)" },
              }}
            >
              <Avatar
                sx={{
                  width: 26,
                  height: 26,
                  bgcolor: "rgba(201,162,77,0.18)",
                  color: TEXT,
                  fontWeight: 900,
                }}
              >
                {displayName?.[0]?.toUpperCase() || "U"}
              </Avatar>

              <Typography sx={{ color: TEXT, fontWeight: 900 }}>{displayName}</Typography>
            </Button>
          </Tooltip>

          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 240,
                bgcolor: "#FFFFFF",
                color: TEXT,
                border: "1px solid #E5E7EB",
                borderRadius: 2,
              },
            }}
          >
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                nav("/dealer/profile");
              }}
              sx={{ fontWeight: 800 }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: DIM }}>
                <PersonRoundedIcon fontSize="small" />
              </ListItemIcon>
              Dealer profile
            </MenuItem>

            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                nav(POST_LISTING_ROUTE);
              }}
              sx={{ fontWeight: 800 }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: DIM }}>
                <AddCircleRoundedIcon fontSize="small" />
              </ListItemIcon>
              Post a listing
            </MenuItem>

            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                nav("/dealer/leads");
              }}
              sx={{ fontWeight: 800 }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: DIM }}>
                <MailRoundedIcon fontSize="small" />
              </ListItemIcon>
              Inbox (Leads)
            </MenuItem>

            <Divider sx={{ borderColor: "#E5E7EB" }} />

            <MenuItem
              disabled={managementLoading}
              onClick={() => {
                goDashboard();
              }}
              sx={{ fontWeight: 800 }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: DIM }}>
                <DashboardRoundedIcon fontSize="small" />
              </ListItemIcon>
              Dashboard
            </MenuItem>

            <MenuItem onClick={handleLogout} sx={{ fontWeight: 800 }}>
              <ListItemIcon sx={{ minWidth: 34, color: DIM }}>
                <LogoutRoundedIcon fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </>
      )}
    </Stack>
  );

  const AuthAreaMobile = (
    <Stack spacing={1} sx={{ mt: 1 }}>
      {!isAuthed ? (
        <>
          <Button
            onClick={() => goAuth("login", POST_LISTING_ROUTE)}
            fullWidth
            variant="contained"
            startIcon={<AddCircleRoundedIcon />}
            sx={{
              justifyContent: "center",
              bgcolor: GOLD,
              color: "#FFFFFF",
              fontWeight: 950,
              textTransform: "none",
              borderRadius: 2,
              py: 1.15,
              boxShadow: "none",
            }}
          >
            Add listing
          </Button>

          <Button
            onClick={() => goAuth("login", loc.pathname)}
            fullWidth
            variant="outlined"
            sx={{
              justifyContent: "center",
              color: TEXT,
              borderColor: "#D9DEE6",
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { borderColor: "rgba(201,162,77,0.45)" },
            }}
          >
            Sign in
          </Button>

          <Button
            onClick={() => goAuth("register", loc.pathname)}
            fullWidth
            variant="outlined"
            sx={{
              justifyContent: "center",
              color: TEXT,
              borderColor: "rgba(244,246,248,0.14)",
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { borderColor: "rgba(201,162,77,0.45)" },
            }}
          >
            Sign up
          </Button>
        </>
      ) : (
        <>
          <Button
            onClick={goPostListing}
            fullWidth
            variant="contained"
            startIcon={<AddCircleRoundedIcon />}
            sx={{
              justifyContent: "center",
              bgcolor: GOLD,
              color: "#FFFFFF",
              fontWeight: 950,
              textTransform: "none",
              borderRadius: 2,
              py: 1.15,
              boxShadow: "none",
            }}
          >
            Add listing
          </Button>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              px: 1,
              py: 1,
              border: "1px solid #E5E7EB",
              borderRadius: 2,
              bgcolor: "#F8F9FA",
            }}
          >
            <Avatar
              sx={{
                width: 34,
                height: 34,
                bgcolor: "rgba(201,162,77,0.18)",
                color: TEXT,
                fontWeight: 900,
              }}
            >
              {displayName?.[0]?.toUpperCase() || "U"}
            </Avatar>

            <Box sx={{ flex: 1 }}>
              <Typography sx={{ color: TEXT, fontWeight: 900, lineHeight: 1.1 }}>{displayName}</Typography>
              <Typography variant="body2" sx={{ color: DIM }}>
                Account
              </Typography>
            </Box>

            <PersonRoundedIcon sx={{ color: DIM }} />
          </Box>

          <Button
            onClick={() => {
              setDrawerOpen(false);
              nav("/dealer/profile");
            }}
            fullWidth
            sx={{
              justifyContent: "flex-start",
              color: TEXT,
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { bgcolor: "#F8F9FA" },
            }}
          >
            Dealer profile
          </Button>

          <Button
            onClick={() => {
              setDrawerOpen(false);
              nav("/dealer/leads");
            }}
            fullWidth
            startIcon={
              <Badge color="secondary" variant="dot" invisible={unreadCount === 0} overlap="circular">
                <MailIcon />
              </Badge>
            }
            sx={{
              justifyContent: "flex-start",
              color: TEXT,
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { bgcolor: "#F8F9FA" },
            }}
          >
            Inbox (Leads)
          </Button>

          <Button
            disabled={managementLoading}
            onClick={() => {
              goDashboard();
            }}
            fullWidth
            sx={{
              justifyContent: "flex-start",
              color: TEXT,
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { bgcolor: "#F8F9FA" },
            }}
          >
            Dashboard
          </Button>

          <Button
            onClick={async () => {
              setDrawerOpen(false);
              await handleLogout();
            }}
            fullWidth
            sx={{
              justifyContent: "flex-start",
              color: TEXT,
              fontWeight: 900,
              textTransform: "none",
              borderRadius: 2,
              py: 1.1,
              "&:hover": { bgcolor: "#F8F9FA" },
            }}
          >
            Logout
          </Button>
        </>
      )}
    </Stack>
  );

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "rgba(255,255,255,0.96)",
          backdropFilter: "blur(14px)",
          borderBottom: "1px solid #E5E7EB",
        }}
      >
        <Toolbar
          sx={{
            minHeight: { xs: 64, md: 72 },
            px: { xs: 1.25, sm: 2, md: 3 },
            display: "flex",
            gap: 1,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1 }}>
            <Typography
              component={RouterLink}
              to="/"
              sx={{
                textDecoration: "none",
                color: "#171717",
                fontFamily: `"Dancing Script", cursive`,
                fontWeight: 700,
                fontSize: { xs: 28, sm: 30, md: 34 },
                letterSpacing: 0.3,
                lineHeight: 1,
                display: "inline-flex",
                alignItems: "baseline",
              }}
            >
              {BRAND}
              <Box
                component="span"
                sx={{
                  ml: 1,
                  fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
                  fontWeight: 800,
                  fontSize: { xs: 10, sm: 11, md: 12 },
                  letterSpacing: 1.2,
                  textTransform: "uppercase",
                  color: "#171717",
                }}
              >
                marketplace
              </Box>
            </Typography>
          </Box>

          <Stack direction="row" spacing={0.5} sx={{ display: { xs: "none", md: "flex" }, alignItems: "center" }}>
            {links.map((l) => (
              <Button
                key={l.to}
                component={RouterLink}
                to={l.to}
                sx={{
                  color: "#334155",
                  fontWeight: 800,
                  textTransform: "none",
                  px: 1.25,
                  borderRadius: 999,
                  "&:hover": { bgcolor: "#F8F9FA" },
                }}
              >
                {l.label}
              </Button>
            ))}
            {AuthAreaDesktop}
          </Stack>

          <IconButton
            onClick={() => setDrawerOpen(true)}
            sx={{
              display: { xs: "inline-flex", md: "none" },
              color: TEXT,
              border: "1px solid #E5E7EB",
              borderRadius: 1,
            }}
            aria-label="Open menu"
          >
            <MenuRoundedIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: "88vw",
            maxWidth: 360,
            bgcolor: "#FFFFFF",
            color: TEXT,
            borderLeft: "1px solid #E5E7EB",
          },
        }}
      >
        <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
          <Typography
            component={RouterLink}
            to="/"
            onClick={() => setDrawerOpen(false)}
            sx={{
              flex: 1,
              textDecoration: "none",
              fontFamily: `"Dancing Script", cursive`,
              fontWeight: 700,
              fontSize: 30,
              color: "#171717",
            }}
          >
            {BRAND}
          </Typography>

          <IconButton onClick={() => setDrawerOpen(false)} sx={{ color: TEXT }} aria-label="Close menu">
            <CloseRoundedIcon />
          </IconButton>
        </Box>

        <Divider sx={{ borderColor: "#E5E7EB" }} />

        <Stack sx={{ p: 2 }} spacing={1}>
          {links.map((l) => (
            <Button
              key={l.to}
              component={RouterLink}
              to={l.to}
              onClick={() => setDrawerOpen(false)}
              fullWidth
              sx={{
                justifyContent: "flex-start",
                color: TEXT,
                fontWeight: 900,
                textTransform: "none",
                borderRadius: 2,
                py: 1.1,
                "&:hover": { bgcolor: "#F8F9FA" },
              }}
            >
              {l.label}
            </Button>
          ))}

          <Divider sx={{ borderColor: "#E5E7EB", my: 1 }} />

          {AuthAreaMobile}
        </Stack>
      </Drawer>
    </>
  );
}
