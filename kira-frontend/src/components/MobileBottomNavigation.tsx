// MAKUTANONI_MOBILE_NAVIGATION_V1

import { Box, Typography } from "@mui/material";
import {
  Link as RouterLink,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";

import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import TravelExploreRoundedIcon from "@mui/icons-material/TravelExploreRounded";

import AddRoundedIcon from "@mui/icons-material/AddRounded";

import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";

import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";

const INK = "#171717";
const MUTED = "#666666";

export const MOBILE_NAV_HEIGHT =
  "calc(68px + env(safe-area-inset-bottom, 0px))";

function within(pathname: string, root: string) {
  return pathname === root ||
    pathname.startsWith(`${root}/`);
}

export default function MobileBottomNavigation() {
  const { isAuthed } = useAuth();
  const { pathname, search } = useLocation();

  const sellPath = "/dealer/sell-studio";

  const sellRoutes = [
    sellPath,
    "/dealer/listings/new",
    "/dealer/onboarding",
  ];

  const isSellRoute =
    sellRoutes.some((path) => within(pathname, path)) ||
    /^\/dealer\/listings\/[^/]+\/edit\/?$/.test(pathname);

  const isSellLogin =
    pathname === "/login" &&
    new URLSearchParams(search).get("next") === sellPath;

  const sellActive = isSellRoute || isSellLogin;

  const accountActive =
    !sellActive &&
    (
      within(pathname, "/dashboard") ||
      within(pathname, "/dealer") ||
      within(pathname, "/management") ||
      within(pathname, "/login") ||
      within(pathname, "/register") ||
      within(pathname, "/forgot-password") ||
      within(pathname, "/reset-password") ||
      within(pathname, "/verify-email")
    );

  const items = [
    {
      id: "home",
      label: "Home",
      path: "/",
      active: pathname === "/",
      icon: pathname === "/"
        ? <HomeRoundedIcon />
        : <HomeOutlinedIcon />,
    },
    {
      id: "explore",
      label: "Explore",
      path: "/marketplace",
      active:
        within(pathname, "/marketplace") ||
        within(pathname, "/listing") ||
        within(pathname, "/explore") ||
        within(pathname, "/listings"),
      icon: within(pathname, "/listing") ||
        within(pathname, "/marketplace")
        ? <TravelExploreRoundedIcon />
        : <SearchRoundedIcon />,
    },
    {
      id: "sell",
      label: "Sell",
      path: isAuthed
        ? sellPath
        : `/login?next=${encodeURIComponent(sellPath)}`,
      active: sellActive,
      icon: <AddRoundedIcon />,
    },
    {
      id: "blog",
      label: "Blog",
      path: "/blog",
      active: within(pathname, "/blog"),
      icon: within(pathname, "/blog")
        ? <ArticleRoundedIcon />
        : <ArticleOutlinedIcon />,
    },
    {
      id: "account",
      label: isAuthed ? "Dashboard" : "Login",
      path: isAuthed ? "/dashboard" : "/login",
      active: accountActive,
      icon: accountActive
        ? <PersonRoundedIcon />
        : <PersonOutlineRoundedIcon />,
    },
  ];

  return (
    <Box
      component="nav"
      aria-label="Mobile navigation"
      sx={{
        display: { xs: "block", md: "none" },
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        height: MOBILE_NAV_HEIGHT,
        zIndex: (theme) => theme.zIndex.appBar,
        bgcolor: "#FFFFFF",
        borderTop: "1px solid #E4E4E4",
        boxShadow: "0 -4px 20px rgba(0,0,0,0.035)",
        boxSizing: "border-box",
        pb: "env(safe-area-inset-bottom, 0px)",
        pl: "env(safe-area-inset-left, 0px)",
        pr: "env(safe-area-inset-right, 0px)",
      }}
    >
      <Box
        sx={{
          height: "100%",
          maxWidth: 600,
          mx: "auto",
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          alignItems: "stretch",
        }}
      >
        {items.map((item) => {
          const isSell = item.id === "sell";

          return (
            <Box
              key={item.id}
              component={RouterLink}
              to={item.path}
              aria-current={item.active ? "page" : undefined}
              onClick={(event: React.MouseEvent<HTMLElement>) => {
                // MAKUTANONI_HOME_REFRESH_V1
                if (item.id !== "home") return;

                if (
                  event.ctrlKey ||
                  event.metaKey ||
                  event.shiftKey ||
                  event.altKey ||
                  event.button !== 0
                ) return;

                window.scrollTo({
                  top: 0,
                  behavior: "instant",
                });

                if (window.location.pathname === "/") {
                  event.preventDefault();

                  window.dispatchEvent(
                    new Event("makutanoni:home-refresh")
                  );
                }
              }}
              sx={{
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "3px",
                color: item.active ? INK : MUTED,
                textDecoration: "none",
                WebkitTapHighlightColor: "transparent",
                "&:focus-visible": {
                  outline: "2px solid #171717",
                  outlineOffset: "-3px",
                  borderRadius: "8px",
                },
                "@media (hover: hover)": {
                  "&:hover": {
                    color: INK,
                    bgcolor: "#FAFAFA",
                  },
                },
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 30,
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: isSell
                    ? INK
                    : item.active
                      ? "#EEEEEE"
                      : "transparent",
                  color: isSell
                    ? "#FFFFFF"
                    : "inherit",
                  "& svg": {
                    fontSize: isSell ? 25 : 23,
                  },
                }}
              >
                {item.icon}
              </Box>

              <Typography
                component="span"
                sx={{
                  fontSize: "10px",
                  fontWeight: item.active ? 700 : 500,
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                }}
              >
                {item.label}
              </Typography>

              <Box
                aria-hidden="true"
                sx={{
                  width: 12,
                  height: 3,
                  borderRadius: "3px",
                  bgcolor: item.active
                    ? INK
                    : "transparent",
                }}
              />
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export function MobileNavigationSpacer() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        display: { xs: "block", md: "none" },
        height: MOBILE_NAV_HEIGHT,
        flexShrink: 0,
      }}
    />
  );
}
