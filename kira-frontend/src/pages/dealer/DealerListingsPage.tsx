import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { gql, useMutation, useQuery } from "urql";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";

import {
  sellerListingState,
  sellerStatusMeta,
} from "../../lib/sellerListingStatus";

import type {
  SellerListingState,
  ModeratedListing,
} from "../../lib/sellerListingStatus";

// MAKUTANONI_INVENTORY_WORKSPACE_V2

const MY_LISTINGS_QUERY = gql`
  query SellerInventory($pagination: PaginationInput) {
    myListings(pagination: $pagination) {
      id
      title
      price
      currency
      status
      moderationStatus
      submittedAt
      isFeatured
      viewsCount
      createdAt
      category {
        name
      }
      images {
        thumbnailUrl
        imageUrl
        isCover
        sortOrder
      }
    }
  }
`;

const PUBLISH = gql`
  mutation Publish($id: ID!) {
    publishListing(listingId: $id) { id status }
  }
`;

const UNPUBLISH = gql`
  mutation Unpublish($id: ID!) {
    unpublishListing(listingId: $id) { id status }
  }
`;

const SOLD = gql`
  mutation Sold($id: ID!) {
    markSold(listingId: $id) { id status }
  }
`;

const SUBMIT = gql`
  mutation Submit($id: ID!) {
    submitListing(listingId: $id) { id submittedAt }
  }
`;

const DELETE = gql`
  mutation Delete($id: ID!) {
    deleteListing(listingId: $id)
  }
`;

type Listing = ModeratedListing & {
  id: string;
  title?: string | null;
  price?: number | string | null;
  currency?: string | null;
  isFeatured?: boolean;
  viewsCount?: number;
  createdAt?: string;
  category?: { name: string } | null;
  images?: {
    thumbnailUrl?: string | null;
    imageUrl?: string | null;
    isCover?: boolean;
    sortOrder?: number;
  }[];
};

type Action =
  | "publish"
  | "unpublish"
  | "sold"
  | "submit"
  | "delete";

const PAGE_SIZE = 24;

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

const filters: {
  value: "all" | SellerListingState;
  label: string;
}[] = [
  { value: "all", label: "All listings" },
  { value: "published", label: "Published" },
  { value: "pending", label: "Pending review" },
  { value: "draft", label: "Drafts" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
  { value: "archived", label: "Archived" },
];

const actionLabels: Record<Action, string> = {
  publish: "Publish listing",
  unpublish: "Unpublish listing",
  sold: "Mark as sold",
  submit: "Submit for review",
  delete: "Delete listing",
};

const actionMessages: Record<Action, string> = {
  publish: "Your listing has been published.",
  unpublish: "Your listing is no longer public.",
  sold: "Your listing has been marked as sold.",
  submit: "Your listing has been submitted for review.",
  delete: "Your listing has been deleted.",
};

function listingImage(listing: Listing): string {
  const images = [...(listing.images || [])].sort(
    (a, b) =>
      Number(Boolean(b.isCover)) -
      Number(Boolean(a.isCover)) ||
      (a.sortOrder || 0) - (b.sortOrder || 0)
  );

  const image = images[0];
  const url = image?.thumbnailUrl || image?.imageUrl || "";

  if (!url) return "";

  if (/^https?:\/\//i.test(url)) {
    return url.replace(/^http:\/\//i, "https://");
  }

  const base = String(
    import.meta.env.VITE_MEDIA_BASE_URL ||
    "https://api.makutanoni.com"
  ).replace(/\/+$/, "");

  return `${base}/${url.replace(/^\/+/, "")}`;
}

function priceLabel(listing: Listing): string {
  if (
    listing.price === null ||
    listing.price === undefined ||
    listing.price === ""
  ) return "Price on request";

  const price = Number(listing.price);

  if (!Number.isFinite(price)) return "Price on request";

  return `${listing.currency || ""} ${price.toLocaleString(
    "en-US",
    { maximumFractionDigits: 2 }
  )}`.trim();
}

function ListingPhoto({ listing }: { listing: Listing }) {
  const url = listingImage(listing);
  const [failedUrl, setFailedUrl] = useState("");

  return (
    <Box sx={{
      width: { xs: 86, sm: 120 },
      aspectRatio: "4 / 3",
      bgcolor: "#F3F3F3",
      flexShrink: 0,
      overflow: "hidden",
      display: "grid",
      placeItems: "center",
    }}>
      {url && failedUrl !== url ? (
        <Box
          component="img"
          src={url}
          alt={listing.title || "Listing photo"}
          loading="lazy"
          onError={() => setFailedUrl(url)}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <ImageOutlinedIcon sx={{ color: "#AAAAAA" }} />
      )}
    </Box>
  );
}

export default function DealerListingsPage() {
  const navigate = useNavigate();

  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<"all" | SellerListingState>("all");

  const [{ data, fetching, error }, refresh] =
    useQuery<{ myListings: Listing[] }>({
      query: MY_LISTINGS_QUERY,
      variables: {
        pagination: {
          limit: PAGE_SIZE + 1,
          offset: page * PAGE_SIZE,
        },
      },
      requestPolicy: "network-only",
    });

  const [, publish] = useMutation(PUBLISH);
  const [, unpublish] = useMutation(UNPUBLISH);
  const [, sold] = useMutation(SOLD);
  const [, submit] = useMutation(SUBMIT);
  const [, remove] = useMutation(DELETE);

  const [anchor, setAnchor] =
    useState<HTMLElement | null>(null);

  const [active, setActive] =
    useState<Listing | null>(null);

  const [confirmation, setConfirmation] =
    useState<{ listing: Listing; action: Action } | null>(null);

  const [busy, setBusy] = useState(false);

  const [notice, setNotice] = useState<{
    message: string;
    severity: "success" | "error";
  } | null>(null);

  const results = data?.myListings || [];
  const hasNext = results.length > PAGE_SIZE;
  const listings = results.slice(0, PAGE_SIZE);

  const visible = listings.filter((listing) => {
    const matchesStatus =
      filter === "all" ||
      sellerListingState(listing) === filter;

    const text = [
      listing.title,
      listing.category?.name,
      listing.currency,
      listing.price,
    ].join(" ").toLowerCase();

    return matchesStatus &&
      text.includes(search.trim().toLowerCase());
  });

  function closeMenu() {
    setAnchor(null);
    setActive(null);
  }

  function requestAction(action: Action) {
    if (!active || busy) return;

    setConfirmation({ listing: active, action });
    closeMenu();
  }

  async function executeAction() {
    if (!confirmation || busy) return;

    const { listing, action } = confirmation;

    setBusy(true);

    try {
      const variables = { id: listing.id };

      const result =
        action === "publish" ? await publish(variables) :
        action === "unpublish" ? await unpublish(variables) :
        action === "sold" ? await sold(variables) :
        action === "submit" ? await submit(variables) :
        await remove(variables);

      if (result.error) {
        setNotice({
          message: friendlyGraphQLErrorMessage(
            result.error.message
          ),
          severity: "error",
        });
        return;
      }

      const field = {
        publish: "publishListing",
        unpublish: "unpublishListing",
        sold: "markSold",
        submit: "submitListing",
        delete: "deleteListing",
      }[action];

      if (!result.data?.[field]) {
        setNotice({
          message: "The action could not be completed. Please try again.",
          severity: "error",
        });
        return;
      }

      setNotice({
        message: actionMessages[action],
        severity: "success",
      });

      setConfirmation(null);

      if (
        action === "delete" &&
        listings.length === 1 &&
        page > 0
      ) {
        setPage(page - 1);
      } else {
        refresh({ requestPolicy: "network-only" });
      }

    } catch (err) {
      setNotice({
        message: friendlyGraphQLErrorMessage(
          err instanceof Error ? err.message : String(err)
        ),
        severity: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const activeState = active
    ? sellerListingState(active)
    : "unknown";

  return (
    <Container maxWidth="lg" sx={{
      py: { xs: 3, md: 5 },
      pb: { xs: 10, md: 5 },
    }}>
      <Stack spacing={2.5}>

        <Box>
          <Button
            size="small"
            startIcon={<ArrowBackRoundedIcon />}
            onClick={() => navigate("/dashboard")}
            sx={{ ...buttonStyle, mb: 2, px: 0 }}
          >
            Dashboard
          </Button>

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
                color: "#96723C",
                fontWeight: 600,
              }}>
                MAKUTANONI / SELLER WORKSPACE
              </Typography>

              <Typography sx={{
                fontSize: { xs: 28, md: 34 },
                fontWeight: 650,
                letterSpacing: "-0.04em",
                mt: 0.75,
              }}>
                My listings
              </Typography>

              <Typography sx={{
                fontSize: 14,
                color: "#666666",
                mt: 0.5,
              }}>
                Manage your products and their availability.
              </Typography>
            </Box>

            <Button
              variant="contained"
              disableElevation
              startIcon={<AddRoundedIcon />}
              onClick={() => navigate("/dealer/sell-studio")}
              sx={{ ...buttonStyle, px: 3, py: 1.25 }}
            >
              New listing
            </Button>
          </Stack>
        </Box>

        {error && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                onClick={() => refresh({
                  requestPolicy: "network-only",
                })}
              >
                Retry
              </Button>
            }
          >
            {friendlyGraphQLErrorMessage(error.message)}
          </Alert>
        )}

        <Box sx={panel}>

          <Box sx={{ p: 2 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search listings on this page"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              inputProps={{ "aria-label": "Search listings" }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "0.1px",
                },
              }}
            />
          </Box>

          <Stack
            direction="row"
            sx={{
              overflowX: "auto",
              borderBottom: "1px solid #E4E4E4",
              px: 2,
            }}
          >
            {filters.map((item) => (
              <Button
                key={item.value}
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                sx={{
                  ...buttonStyle,
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  px: 1.5,
                  py: 1.5,
                  fontSize: 12,
                  color: filter === item.value
                    ? "#171717"
                    : "#777777",
                  borderBottom: filter === item.value
                    ? "2px solid #171717"
                    : "2px solid transparent",
                }}
              >
                {item.label}
              </Button>
            ))}
          </Stack>

          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ p: 2 }}
          >
            <Typography sx={{ fontSize: 13, color: "#777777" }}>
              {fetching
                ? "Loading inventory..."
                : error
                  ? "Inventory unavailable"
                  : `${visible.length} shown · Page ${page + 1}`}
            </Typography>

            {fetching && <CircularProgress size={17} />}
          </Stack>

          {!fetching && !error && visible.length === 0 && (
            <Stack
              alignItems="center"
              spacing={1.5}
              sx={{ px: 3, py: 7 }}
            >
              <Inventory2OutlinedIcon sx={{
                fontSize: 38,
                color: "#AAAAAA",
              }} />

              <Typography sx={{ fontWeight: 600 }}>
                {listings.length === 0
                  ? "No listings on this page"
                  : "No matching listings"}
              </Typography>

              <Typography
                color="text.secondary"
                variant="body2"
                textAlign="center"
              >
                {listings.length === 0
                  ? "Create a listing to connect with buyers."
                  : "Try another search or listing status."}
              </Typography>

              <Button
                variant="outlined"
                sx={buttonStyle}
                onClick={() => {
                  if (listings.length === 0) {
                    navigate("/dealer/sell-studio");
                  } else {
                    setSearch("");
                    setFilter("all");
                  }
                }}
              >
                {listings.length === 0
                  ? "Create listing"
                  : "Clear filters"}
              </Button>
            </Stack>
          )}

          {!fetching && !error && visible.map((listing) => {
            const state = sellerListingState(listing);
            const meta = sellerStatusMeta[state];

            return (
              <Stack
                key={listing.id}
                direction="row"
                alignItems="center"
                spacing={{ xs: 1.25, sm: 2 }}
                sx={{
                  px: { xs: 1.5, sm: 2 },
                  py: 2,
                  borderTop: "1px solid #EEEEEE",
                }}
              >
                <ListingPhoto listing={listing} />

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{
                    fontSize: { xs: 13, sm: 15 },
                    fontWeight: 600,
                    overflowWrap: "anywhere",
                  }}>
                    {listing.title || "Untitled listing"}
                  </Typography>

                  <Typography sx={{
                    fontSize: 14,
                    fontWeight: 650,
                    mt: 0.5,
                  }}>
                    {priceLabel(listing)}
                  </Typography>

                  <Stack
                    direction="row"
                    alignItems="center"
                    gap={1}
                    flexWrap="wrap"
                    sx={{ mt: 1 }}
                  >
                    <Box sx={{
                      px: 0.9,
                      py: 0.4,
                      fontSize: 11,
                      fontWeight: 600,
                      color: meta.color,
                      bgcolor: meta.background,
                    }}>
                      {meta.label}
                    </Box>

                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.5}
                    >
                      <VisibilityOutlinedIcon sx={{
                        fontSize: 14,
                        color: "#888888",
                      }} />

                      <Typography sx={{
                        fontSize: 11,
                        color: "#777777",
                      }}>
                        {Number(
                          listing.viewsCount || 0
                        ).toLocaleString()} views
                      </Typography>
                    </Stack>
                  </Stack>

                  <Typography sx={{
                    fontSize: 11,
                    color: "#777777",
                    mt: 0.75,
                  }}>
                    {listing.category?.name || "Marketplace"}
                    {listing.isFeatured ? " · Featured" : ""}
                  </Typography>
                </Box>

                <Stack direction="row" alignItems="center">
                  {state === "draft" && (
                    <Button
                      size="small"
                      sx={{
                        ...buttonStyle,
                        display: { xs: "none", sm: "inline-flex" },
                      }}
                      onClick={() => navigate(
                        `/dealer/listings/${listing.id}/edit`
                      )}
                    >
                      Edit
                    </Button>
                  )}

                  <IconButton
                    aria-label={`Manage ${listing.title || "listing"}`}
                    disabled={busy}
                    onClick={(e) => {
                      setActive(listing);
                      setAnchor(e.currentTarget);
                    }}
                  >
                    <MoreVertRoundedIcon />
                  </IconButton>
                </Stack>
              </Stack>
            );
          })}

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              p: 2,
              borderTop: "1px solid #E4E4E4",
            }}
          >
            <Button
              variant="outlined"
              disabled={page === 0 || fetching || busy}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              sx={buttonStyle}
            >
              Previous
            </Button>

            <Typography sx={{ fontSize: 12, color: "#777777" }}>
              Page {page + 1}
            </Typography>

            <Button
              variant="outlined"
              disabled={!hasNext || fetching || busy || Boolean(error)}
              onClick={() => setPage((p) => p + 1)}
              sx={buttonStyle}
            >
              Next
            </Button>
          </Stack>
        </Box>
      </Stack>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={closeMenu}
      >
        {activeState === "draft" && (
          <MenuItem onClick={() => {
            const id = active?.id;
            closeMenu();
            if (id) navigate(`/dealer/listings/${id}/edit`);
          }}>
            Edit listing
          </MenuItem>
        )}

        {activeState === "draft" && (
          <MenuItem onClick={() => requestAction("submit")}>
            Submit for review
          </MenuItem>
        )}

        {activeState === "approved" && (
          <MenuItem onClick={() => requestAction("publish")}>
            Publish listing
          </MenuItem>
        )}

        {activeState === "published" && (
          <MenuItem onClick={() => {
            const id = active?.id;
            closeMenu();
            if (id) navigate(`/listing/${id}`);
          }}>
            View public listing
          </MenuItem>
        )}

        {activeState === "published" && (
          <MenuItem onClick={() => requestAction("unpublish")}>
            Unpublish listing
          </MenuItem>
        )}

        {activeState === "published" && (
          <MenuItem onClick={() => requestAction("sold")}>
            Mark as sold
          </MenuItem>
        )}

        {activeState === "pending" && (
          <MenuItem disabled>Awaiting approval</MenuItem>
        )}

        {activeState === "rejected" && (
          <MenuItem disabled>Listing rejected</MenuItem>
        )}

        {activeState === "unknown" && (
          <MenuItem disabled>Status unavailable</MenuItem>
        )}

        <MenuItem
          onClick={() => requestAction("delete")}
          sx={{ color: "#B42318" }}
        >
          Delete listing
        </MenuItem>
      </Menu>

      <Dialog
        open={Boolean(confirmation)}
        onClose={() => {
          if (!busy) setConfirmation(null);
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: { borderRadius: "0.1px" },
        }}
      >
        <DialogTitle sx={{ fontWeight: 650 }}>
          {confirmation
            ? actionLabels[confirmation.action]
            : ""}
        </DialogTitle>

        <DialogContent>
          <Typography variant="body2">
            {confirmation?.listing.title || "This listing"}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1.5 }}
          >
            {confirmation?.action === "delete"
              ? "This permanently removes the listing and may remove associated records. This cannot be undone."
              : confirmation?.action === "submit"
                ? "After submission, your listing will be locked while it awaits review."
                : "Confirm that you want to update this listing."}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            disabled={busy}
            onClick={() => setConfirmation(null)}
            sx={buttonStyle}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            disableElevation
            color={
              confirmation?.action === "delete"
                ? "error"
                : "primary"
            }
            disabled={busy}
            onClick={executeAction}
            sx={buttonStyle}
          >
            {busy ? "Please wait..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={6000}
        onClose={() => setNotice(null)}
        anchorOrigin={{
          vertical: "top",
          horizontal: "center",
        }}
      >
        <Alert
          severity={notice?.severity || "success"}
          onClose={() => setNotice(null)}
          sx={{ width: "100%" }}
        >
          {notice?.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}
