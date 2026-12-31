import { useEffect, type ReactNode } from "react";
import {
  sellerListingState,
  sellerStatusMeta,
} from "../lib/sellerListingStatus";

// MAKUTANONI_DASHBOARD_MODERATION_V1
import { useNavigate } from "react-router-dom";
import { useQuery, gql } from "urql";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import Badge from "@mui/material/Badge";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";

import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";

// MAKUTANONI_SELLER_WORKSPACE_V1

const PROFILE_QUERY = gql`
  query WorkspaceProfile {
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
    }
  }
`;

const INVENTORY_QUERY = gql`
  query WorkspaceInventory {
    myListings {
      id
      status
      moderationStatus
      submittedAt
      isFeatured
      viewsCount
      createdAt
    }
    myLeads {
      id
      createdAt
    }
    unreadLeadsCount
  }
`;

type Seller = {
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
};

type Inventory = {
  myListings: {
    id: string;
    status: string;
    moderationStatus: string;
    submittedAt: string | null;
    isFeatured: boolean;
    viewsCount: number;
    createdAt: string;
  }[];
  myLeads: {
    id: string;
    createdAt: string;
  }[];
  unreadLeadsCount: number;
};

const panel = {
  bgcolor: "#FFFFFF",
  border: "1px solid #E4E4E4",
  borderRadius: "0.1px",
  boxShadow: "none",
};

const buttonStyle = {
  borderRadius: "0.1px",
  textTransform: "none",
  fontWeight: 600,
  boxShadow: "none",
  "&:hover": { boxShadow: "none" },
};

function Metric({
  label,
  value,
  helper,
  icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: ReactNode;
}) {
  return (
    <Box sx={{ ...panel, p: { xs: 1.75, md: 2.5 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
      >
        <Typography
          sx={{ fontSize: 12, color: "#666666" }}
        >
          {label}
        </Typography>
        <Box sx={{ color: "#777777", display: "flex" }}>
          {icon}
        </Box>
      </Stack>

      <Typography sx={{
        fontSize: { xs: 26, md: 32 },
        fontWeight: 650,
        letterSpacing: "-0.04em",
        mt: 1,
        lineHeight: 1.2,
      }}>
        {value}
      </Typography>

      <Typography sx={{
        fontSize: 12,
        color: "#777777",
        mt: 0.75,
      }}>
        {helper}
      </Typography>
    </Box>
  );
}

function WorkspaceLink({
  title,
  description,
  icon,
  onClick,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 2,
        textAlign: "left",
        fontFamily: "inherit",
        bgcolor: "#FFFFFF",
        color: "#171717",
        border: 0,
        borderBottom: "1px solid #EEEEEE",
        px: 2,
        py: 2,
        cursor: "pointer",
        "&:last-child": { borderBottom: 0 },
        "&:hover": { bgcolor: "#F8F8F8" },
        "&:focus-visible": {
          outline: "2px solid #96723C",
          outlineOffset: "-2px",
        },
      }}
    >
      <Box sx={{
        width: 42,
        height: 42,
        bgcolor: "#F5F5F5",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
      }}>
        {icon}
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography sx={{
          fontSize: 12,
          color: "#777777",
          mt: 0.4,
        }}>
          {description}
        </Typography>
      </Box>

      <ChevronRightRoundedIcon sx={{
        color: "#888888",
        fontSize: 20,
      }} />
    </Box>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();

  const [profileResult, retryProfile] = useQuery<{
    myDealerProfile: Seller | null;
  }>({
    query: PROFILE_QUERY,
    requestPolicy: "network-only",
  });

  const seller = profileResult.data?.myDealerProfile;

  const [inventoryResult, retryInventory] =
    useQuery<Inventory>({
      query: INVENTORY_QUERY,
      pause: !seller?.id,
      requestPolicy: "network-only",
    });

  const listings = inventoryResult.data?.myListings ?? [];
  const leads = inventoryResult.data?.myLeads ?? [];
  const unread = inventoryResult.data?.unreadLeadsCount ?? 0;

  // MAKUTANONI_UNREAD_BADGE_SYNC_V1
  useEffect(() => {
    if (!seller?.id) return;

    const refreshInventory = () => {
      retryInventory({ requestPolicy: "network-only" });
    };

    window.addEventListener(
      "makutanoni:leads-changed",
      refreshInventory
    );

    return () => {
      window.removeEventListener(
        "makutanoni:leads-changed",
        refreshInventory
      );
    };
  }, [seller?.id, retryInventory]);

  const views = listings.reduce((sum, item) => {
    const value = Number(item.viewsCount);
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);

  const featured = listings.filter(
    (item) => item.isFeatured
  ).length;

  const profileFields = seller ? [
    seller.dealershipName,
    seller.phone,
    seller.whatsapp,
    seller.emailPublic,
    seller.city,
    seller.region,
    seller.country,
    seller.bio,
  ] : [];

  const completion = seller
    ? Math.round(
        profileFields.filter(
          (value) => Boolean(value?.trim())
        ).length / 8 * 100
      )
    : 0;

  const statsReady =
    Boolean(inventoryResult.data) && !inventoryResult.error;

  const metric = (value: number) =>
    statsReady ? value.toLocaleString() : "—";

  // Display actual backend statuses without guessing
  // whether a listing has passed moderation.
  const statusCounts = new Map<string, number>();

  for (const listing of listings) {
    const status =
      sellerStatusMeta[sellerListingState(listing)].label;

    statusCounts.set(
      status,
      (statusCounts.get(status) || 0) + 1
    );
  }

  const statusLabel = (status: string) =>
    status.replace(/_/g, " ").replace(
      /\b\w/g,
      (letter) => letter.toUpperCase()
    );

  if (profileResult.fetching && !profileResult.data) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 10 }}>
        <CircularProgress size={26} />
        <Typography color="text.secondary">
          Preparing your account...
        </Typography>
      </Stack>
    );
  }

  if (profileResult.error) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Stack spacing={2}>
          <Alert severity="error">
            {friendlyGraphQLErrorMessage(
              profileResult.error.message
            )}
          </Alert>
          <Button
            sx={buttonStyle}
            onClick={() => retryProfile({
              requestPolicy: "network-only",
            })}
          >
            Try again
          </Button>
        </Stack>
      </Container>
    );
  }

  if (!seller) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Stack spacing={3}>
          <Box>
            <Typography sx={{
              fontSize: 12,
              letterSpacing: "0.1em",
              color: "#777777",
            }}>
              MAKUTANONI
            </Typography>
            <Typography sx={{
              fontSize: 30,
              fontWeight: 650,
              mt: 1,
            }}>
              My account
            </Typography>
            <Typography color="text.secondary">
              Welcome to your marketplace.
            </Typography>
          </Box>

          <Box sx={{ ...panel, p: 3 }}>
            <StorefrontOutlinedIcon sx={{
              fontSize: 32,
              color: "#96723C",
            }} />

            <Typography sx={{
              fontSize: 20,
              fontWeight: 600,
              mt: 2,
            }}>
              Start selling
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Create your seller profile and start
              connecting with buyers on Makutanoni.
            </Typography>

            <Button
              fullWidth
              variant="contained"
              disableElevation
              sx={{ ...buttonStyle, mt: 3, py: 1.5 }}
              onClick={() => navigate("/dealer/onboarding")}
            >
              Create seller profile
            </Button>
          </Box>

          <Button
            variant="outlined"
            sx={buttonStyle}
            onClick={() => navigate("/marketplace")}
          >
            Explore marketplace
          </Button>
        </Stack>
      </Container>
    );
  }

  return (
    <Box sx={{
      bgcolor: "#F7F7F7",
      minHeight: "75vh",
      py: { xs: 3, md: 5 },
    }}>
      <Container maxWidth="lg">
        <Stack spacing={3}>

          {/* Workspace header */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={2}
          >
            <Box>
              <Typography sx={{
                fontSize: 11,
                letterSpacing: "0.12em",
                fontWeight: 600,
                color: "#96723C",
              }}>
                MAKUTANONI / SELLER WORKSPACE
              </Typography>

              <Typography sx={{
                fontSize: { xs: 28, md: 34 },
                fontWeight: 650,
                letterSpacing: "-0.04em",
                mt: 0.75,
              }}>
                Overview
              </Typography>

              <Typography sx={{
                color: "#666666",
                fontSize: 14,
                mt: 0.5,
              }}>
                Welcome back, {seller.dealershipName}.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5}>
              <Badge
                badgeContent={statsReady ? unread : 0}
                color="error"
              >
                <IconButton
                  aria-label="Buyer inquiries"
                  onClick={() => navigate("/dealer/leads")}
                  sx={{
                    ...panel,
                    width: 44,
                    height: 44,
                  }}
                >
                  <NotificationsNoneRoundedIcon />
                </IconButton>
              </Badge>

              <Button
                variant="contained"
                disableElevation
                startIcon={<AddRoundedIcon />}
                onClick={() => navigate("/dealer/sell-studio")}
                sx={{ ...buttonStyle, px: 3, flex: 1 }}
              >
                New listing
              </Button>
            </Stack>
          </Stack>

          <Divider />

          {inventoryResult.error && (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => retryInventory({
                    requestPolicy: "network-only",
                  })}
                >
                  Retry
                </Button>
              }
            >
              {friendlyGraphQLErrorMessage(
                inventoryResult.error.message
              )}
            </Alert>
          )}

          {/* Performance metrics */}
          <Box sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: { xs: 1.25, md: 2 },
          }}>
            <Metric
              label="Total listings"
              value={metric(listings.length)}
              helper="Your inventory"
              icon={<Inventory2OutlinedIcon fontSize="small" />}
            />
            <Metric
              label="Buyer inquiries"
              value={metric(leads.length)}
              helper={
                statsReady && unread > 0
                  ? `${unread} unread`
                  : "Customer interest"
              }
              icon={<ChatBubbleOutlineRoundedIcon fontSize="small" />}
            />
            <Metric
              label="Total views"
              value={metric(views)}
              helper="All-time listing views"
              icon={<VisibilityOutlinedIcon fontSize="small" />}
            />
            <Metric
              label="Profile completion"
              value={`${completion}%`}
              helper="Seller information"
              icon={<PersonOutlineRoundedIcon fontSize="small" />}
            />
          </Box>

          {/* Main workspace */}
          <Box sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1.65fr) minmax(0, 1fr)",
            },
            alignItems: "start",
            gap: 2,
          }}>
            <Stack spacing={2}>

              <Box sx={panel}>
                <Stack sx={{ p: 2.5 }} spacing={0.5}>
                  <Typography sx={{
                    fontSize: 17,
                    fontWeight: 650,
                  }}>
                    Seller workspace
                  </Typography>
                  <Typography sx={{
                    fontSize: 13,
                    color: "#777777",
                  }}>
                    Everything you need to manage your business.
                  </Typography>
                </Stack>

                <Divider />

                <WorkspaceLink
                  title="My listings"
                  description="Manage products, prices and listing status"
                  icon={<Inventory2OutlinedIcon />}
                  onClick={() => navigate("/dealer/listings")}
                />

                <WorkspaceLink
                  title="Buyer inquiries"
                  description="View and respond to interested buyers"
                  icon={<ChatBubbleOutlineRoundedIcon />}
                  onClick={() => navigate("/dealer/leads")}
                />

                <WorkspaceLink
                  title="Listing photos"
                  description="Manage your product photography"
                  icon={<CameraAltOutlinedIcon />}
                  onClick={() => navigate("/dealer/images")}
                />

                <WorkspaceLink
                  title="My Account"
                  description="Manage your profile, identity and account security"
                  icon={<PersonOutlineRoundedIcon />}
                  onClick={() => navigate("/dealer/account")}
                />

                <WorkspaceLink
                  title="Settings"
                  description="Manage your seller preferences"
                  icon={<SettingsOutlinedIcon />}
                  onClick={() => navigate("/dealer/settings")}
                />
              </Box>

              <Box sx={{ ...panel, p: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography sx={{
                    fontSize: 16,
                    fontWeight: 650,
                  }}>
                    Inventory summary
                  </Typography>

                  <Button
                    size="small"
                    sx={buttonStyle}
                    onClick={() => navigate("/dealer/listings")}
                  >
                    View all
                  </Button>
                </Stack>

                <Divider sx={{ my: 2 }} />

                {!statsReady ? (
                  <Typography color="text.secondary" variant="body2">
                    {inventoryResult.error
                      ? "Inventory information unavailable."
                      : "Loading your inventory..."}
                  </Typography>
                ) : listings.length === 0 ? (
                  <Typography color="text.secondary" variant="body2">
                    Your inventory is empty. Create your first listing.
                  </Typography>
                ) : (
                  <Stack spacing={1.75}>
                    {Array.from(statusCounts.entries()).map(
                      ([status, count]) => (
                        <Stack
                          key={status}
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                        >
                          <Typography sx={{
                            fontSize: 13,
                            color: "#666666",
                          }}>
                            {statusLabel(status)}
                          </Typography>
                          <Typography sx={{
                            fontSize: 14,
                            fontWeight: 600,
                          }}>
                            {count}
                          </Typography>
                        </Stack>
                      )
                    )}

                    <Divider />

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                    >
                      <Typography sx={{
                        fontSize: 13,
                        color: "#666666",
                      }}>
                        Featured listings
                      </Typography>
                      <Typography sx={{
                        fontSize: 14,
                        fontWeight: 600,
                      }}>
                        {featured}
                      </Typography>
                    </Stack>
                  </Stack>
                )}
              </Box>
            </Stack>

            {/* Seller profile */}
            <Stack spacing={2}>
              <Box sx={{ ...panel, p: 2.5 }}>
                <Typography sx={{
                  fontSize: 16,
                  fontWeight: 650,
                }}>
                  Seller profile
                </Typography>

                <Typography sx={{
                  fontSize: 13,
                  color: seller.isVerified
                    ? "#287D3C"
                    : "#96723C",
                  mt: 1,
                }}>
                  {seller.isVerified
                    ? "Verified seller"
                    : "Not verified"}
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Stack
                  direction="row"
                  justifyContent="space-between"
                >
                  <Typography sx={{
                    fontSize: 13,
                    color: "#666666",
                  }}>
                    Profile completion
                  </Typography>
                  <Typography sx={{
                    fontSize: 13,
                    fontWeight: 650,
                  }}>
                    {completion}%
                  </Typography>
                </Stack>

                <LinearProgress
                  variant="determinate"
                  value={completion}
                  sx={{
                    mt: 1.5,
                    height: 5,
                    bgcolor: "#EEEEEE",
                    borderRadius: 0,
                    "& .MuiLinearProgress-bar": {
                      bgcolor: "#96723C",
                    },
                  }}
                />

                <Stack spacing={1.5} sx={{ mt: 3 }}>
                  {[
                    ["Phone number", seller.phone],
                    ["WhatsApp", seller.whatsapp],
                    ["Public email", seller.emailPublic],
                  ].map(([label, value]) => (
                    <Stack
                      key={label}
                      direction="row"
                      justifyContent="space-between"
                    >
                      <Typography sx={{ fontSize: 13 }}>
                        {label}
                      </Typography>
                      <Typography sx={{
                        fontSize: 12,
                        color: value ? "#287D3C" : "#96723C",
                      }}>
                        {value ? "Added" : "Missing"}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>

                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ ...buttonStyle, mt: 3, py: 1.25 }}
                  onClick={() => navigate("/dealer/profile")}
                >
                  Edit seller profile
                </Button>
              </Box>

              <Box sx={{ ...panel, p: 2.5 }}>
                <ChatBubbleOutlineRoundedIcon sx={{
                  color: "#777777",
                  fontSize: 24,
                }} />

                <Typography sx={{
                  fontSize: 16,
                  fontWeight: 650,
                  mt: 1.5,
                }}>
                  Buyer inquiries
                </Typography>

                <Typography sx={{
                  fontSize: 13,
                  color: "#666666",
                  mt: 1,
                }}>
                  {!statsReady
                    ? "Your inquiry information is loading or unavailable."
                    : unread > 0
                      ? `You have ${unread} unread inquiries.`
                      : "You have no unread inquiries."}
                </Typography>

                <Button
                  fullWidth
                  variant="outlined"
                  sx={{ ...buttonStyle, mt: 2, py: 1.25 }}
                  onClick={() => navigate("/dealer/leads")}
                >
                  View inquiries
                </Button>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
