// MAKUTANONI_ACCOUNT_REFINEMENT_V1
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";

import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import HeadsetMicOutlinedIcon from "@mui/icons-material/HeadsetMicOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

import { Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "urql";
import { useAuth } from "../../contexts/AuthContext";
import { MY_DEALER_PROFILE_QUERY } from "../../graphql/dealer";

type Dealer = {
  id: string;
  dealershipName: string;
  city?: string;
  region?: string;
  country?: string;
  isVerified?: boolean;
};

export default function DealerAccountPage() {
  const { user, isAuthed, logout } = useAuth();
  const navigate = useNavigate();

  const [{ data, fetching, error }] = useQuery<{
    myDealerProfile: Dealer | null;
  }>({
    query: MY_DEALER_PROFILE_QUERY,
    requestPolicy: "cache-and-network",
    pause: !user || !isAuthed,
  });

  if (!user || !isAuthed) {
    return <Navigate to="/login" replace />;
  }

  const dealer = data?.myDealerProfile;
  const name = dealer?.dealershipName || user.username;

  const location = [
    dealer?.city,
    dealer?.country,
  ].filter(Boolean).join(", ");

  const accent = "#16805c";

  const sections = [
    {
      title: "ACCOUNT",
      items: [
        {
          icon: <PersonOutlineIcon />,
          label: "Account information",
          description: user.email,
          path: "",
        },
        {
          icon: <StorefrontOutlinedIcon />,
          label: "Business profile",
          description: "Manage your public seller information",
          path: "/dealer/profile",
        },
        {
          icon: <ShieldOutlinedIcon />,
          label: "Seller verification",
          description: dealer
            ? dealer.isVerified
              ? "Verified"
              : "Not verified"
            : "Status unavailable",
          path: "",
        },
        {
          icon: <LockOutlinedIcon />,
          label: "Reset password",
          description: "Recover or reset your password",
          path: "/forgot-password",
        },
      ],
    },
    {
      title: "WORKSPACE",
      items: [
        {
          icon: <DashboardOutlinedIcon />,
          label: "Seller workspace",
          description: "Manage listings and buyer inquiries",
          path: "/dashboard",
        },
      ],
    },
    {
      title: "PREFERENCES",
      items: [
        {
          icon: <NotificationsNoneOutlinedIcon />,
          label: "Notifications",
          description: "View your account and marketplace updates",
          path: "/dealer/notifications",
        },
        {
          icon: <SettingsOutlinedIcon />,
          label: "Settings",
          description: "Manage your account preferences",
          path: "/dealer/settings",
        },
      ],
    },
    {
      title: "SUPPORT",
      items: [
        {
          icon: <HeadsetMicOutlinedIcon />,
          label: "Help & support",
          description: "Contact Makutanoni",
          path: "/contact",
        },
      ],
    },
  ];

  return (
    <Container
      maxWidth="sm"
      sx={{
        pt: { xs: 5, md: 8 },
        pb: { xs: 12, md: 6 },
      }}
    >
      <Typography
        variant="h5"
        sx={{ fontWeight: 800, letterSpacing: -0.6 }}
      >
        My Account
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ fontSize: 14, mt: 0.5 }}
      >
        Manage your identity and seller account.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Unable to load seller information.
        </Alert>
      )}

      {fetching && !dealer && (
        <CircularProgress size={20} sx={{ mt: 2 }} />
      )}

      <Stack
        alignItems="center"
        spacing={1}
        sx={{ py: 4 }}
      >
        <Avatar
          sx={{
            width: 88,
            height: 88,
            bgcolor: "#171717",
            fontSize: 32,
            fontWeight: 700,
          }}
        >
          {name.charAt(0).toUpperCase()}
        </Avatar>

        <Typography variant="h6" fontWeight={800}>
          {name}
        </Typography>

        {location && (
          <Typography
            color="text.secondary"
            fontSize={13}
          >
            {location}
          </Typography>
        )}

        {dealer && (
          <Typography
            fontSize={12}
            fontWeight={600}
            sx={{
              color: dealer.isVerified
                ? accent
                : "#98743a",
            }}
          >
            {dealer.isVerified
              ? "Verified seller"
              : "Not verified"}
          </Typography>
        )}

        <Button
          variant="outlined"
          onClick={() => navigate("/dealer/profile")}
          sx={{
            mt: 1,
            px: 3,
            color: "#171717",
            borderColor: "#ddd",
            borderRadius: 2,
            textTransform: "none",
          }}
        >
          Edit profile
        </Button>
      </Stack>

      {sections.map((section) => (
        <Box key={section.title} sx={{ mb: 3 }}>
          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1,
              color: "text.secondary",
              mb: 1,
            }}
          >
            {section.title}
          </Typography>

          <List disablePadding>
            {section.items.map((item) => (
              <Box key={item.label}>
                <ListItemButton
                  component={item.path ? "button" : "div"}
                  onClick={
                    item.path
                      ? () => navigate(item.path)
                      : undefined
                  }
                  sx={{
                    width: "100%",
                    textAlign: "left",
                    px: 0.5,
                    py: 1.2,
                    cursor: item.path ? "pointer" : "default",
                    "&:hover": {
                      bgcolor: item.path
                        ? "action.hover"
                        : "transparent",
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{ minWidth: 42, color: accent }}
                  >
                    {item.icon}
                  </ListItemIcon>

                  <ListItemText
                    primary={item.label}
                    secondary={item.description}
                    sx={{ flex: 1, minWidth: 0, mr: 2 }}
                    primaryTypographyProps={{
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                    secondaryTypographyProps={{
                      fontSize: 12,
                    }}
                  />

                  {item.path && (
                    <ChevronRightIcon
                      sx={{
                        color: "#999",
                        fontSize: 20,
                        ml: "auto",
                        flexShrink: 0,
                      }}
                    />
                  )}
                </ListItemButton>

                <Divider />
              </Box>
            ))}
          </List>
        </Box>
      ))}

      <ListItemButton
        onClick={async () => {
          try {
            await logout();
          } finally {
            navigate("/login", { replace: true });
          }
        }}
        sx={{ width: "100%", px: 0.5, color: "#b42318" }}
      >
        <ListItemIcon
          sx={{ minWidth: 42, color: "#b42318" }}
        >
          <LogoutOutlinedIcon />
        </ListItemIcon>

        <ListItemText
          primary="Sign out"
          primaryTypographyProps={{
            fontSize: 14,
            fontWeight: 600,
          }}
        />
      </ListItemButton>
    </Container>
  );
}
