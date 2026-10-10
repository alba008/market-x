import * as React from "react";
import { useNavigate } from "react-router-dom";
import { gql, useMutation, useQuery } from "urql";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
  CircularProgress,
} from "@mui/material";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";

const MY_LISTINGS_QUERY = gql`
  query MyListings {
    myListings {
      id
      title
      price
      currency
      status
      isFeatured
      viewsCount
      createdAt
    }
  }
`;

const PUBLISH_MUTATION = gql`
  mutation Publish($id: ID!) {
    publishListing(listingId: $id) {
      id
      status
    }
  }
`;

const UNPUBLISH_MUTATION = gql`
  mutation Unpublish($id: ID!) {
    unpublishListing(listingId: $id) {
      id
      status
    }
  }
`;

const SOLD_MUTATION = gql`
  mutation Sold($id: ID!) {
    markSold(listingId: $id) {
      id
      status
    }
  }
`;

const DELETE_MUTATION = gql`
  mutation Delete($id: ID!) {
    deleteListing(listingId: $id)
  }
`;

type ListingRow = {
  id: string;
  title?: string | null;
  price?: number | null;
  currency?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  viewsCount?: number | null;
  createdAt?: string | null;
};

function StatusChip({ status }: { status?: string | null }) {
  const s = (status || "").toUpperCase();
  if (s.includes("PUBLISH")) return <Chip size="small" label="Published" color="success" />;
  if (s.includes("SOLD")) return <Chip size="small" label="Sold" color="warning" />;
  return <Chip size="small" label="Draft" variant="outlined" />;
}

export default function DealerListingsPage() {
  const navigate = useNavigate();

  const [{ data, fetching, error }, reexecute] = useQuery<{ myListings: ListingRow[] }>({
    query: MY_LISTINGS_QUERY,
    requestPolicy: "cache-and-network",
  });

  const [, doPublish] = useMutation(PUBLISH_MUTATION);
  const [, doUnpublish] = useMutation(UNPUBLISH_MUTATION);
  const [, doSold] = useMutation(SOLD_MUTATION);
  const [, doDelete] = useMutation(DELETE_MUTATION);

  const listings = data?.myListings ?? [];

  const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const openMenu = (e: React.MouseEvent<HTMLElement>, id: string) => {
    setMenuAnchor(e.currentTarget);
    setActiveId(id);
  };
  const closeMenu = () => {
    setMenuAnchor(null);
    setActiveId(null);
  };

  async function run(action: "publish" | "unpublish" | "sold" | "delete") {
    if (!activeId) return;
    closeMenu();

    try {
      if (action === "publish") await doPublish({ id: activeId });
      if (action === "unpublish") await doUnpublish({ id: activeId });
      if (action === "sold") await doSold({ id: activeId });
      if (action === "delete") await doDelete({ id: activeId });
    } finally {
      reexecute({ requestPolicy: "network-only" });
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        alignItems={{ xs: "stretch", md: "center" }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
            My Listings
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Create, publish, and manage your inventory.
          </Typography>
          {error ? (
            <Typography color="error" sx={{ mt: 1 }}>
              {error.message}
            </Typography>
          ) : null}
        </Box>

        <Button
          variant="contained"
          size="large"
          startIcon={<AddCircleOutlineRoundedIcon />}
          sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
          onClick={() => navigate("/dealer/listings/new")}
        >
          New Listing
        </Button>
      </Stack>

      <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography sx={{ fontWeight: 950 }}>Inventory</Typography>
            {fetching ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">
                  Loading…
                </Typography>
              </Stack>
            ) : null}
          </Stack>

          <Divider sx={{ my: 2 }} />

          {!fetching && listings.length === 0 ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <Typography sx={{ fontWeight: 950, fontSize: 18 }}>
                No listings yet
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Create your first listing to start receiving leads.
              </Typography>
              <Button
                sx={{ mt: 2, textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
                variant="contained"
                startIcon={<AddCircleOutlineRoundedIcon />}
                onClick={() => navigate("/dealer/listings/new")}
              >
                Create listing
              </Button>
            </Box>
          ) : (
            <Box sx={{ display: "grid", gap: 1.25 }}>
              {listings.map((l) => (
                <Card
                  key={l.id}
                  elevation={0}
                  sx={{
                    borderRadius: 2.5,
                    border: "1px solid",
                    borderColor: "divider",
                    overflow: "hidden",
                  }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 950 }} noWrap>
                          {l.title || `Listing #${l.id}`}
                        </Typography>

                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }} flexWrap="wrap">
                          <StatusChip status={l.status} />
                          {l.isFeatured ? <Chip size="small" label="Featured" color="warning" /> : null}
                          <Chip size="small" variant="outlined" label={`${Number(l.viewsCount || 0).toLocaleString()} views`} />
                          <Chip
                            size="small"
                            variant="outlined"
                            label={`${l.currency || ""} ${Number(l.price || 0).toLocaleString()}`}
                          />
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Button
                          size="small"
                          variant="outlined"
                          sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2 }}
                          onClick={() => navigate(`/dealer/listings/${l.id}/edit`)}
                        >
                          Edit
                        </Button>

                        <IconButton
                          onClick={(e) => openMenu(e, l.id)}
                          sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}
                        >
                          <MoreVertRoundedIcon />
                        </IconButton>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}

          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={closeMenu}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
          >
            <MenuItem onClick={() => run("publish")}>Publish</MenuItem>
            <MenuItem onClick={() => run("unpublish")}>Unpublish</MenuItem>
            <MenuItem onClick={() => run("sold")}>Mark sold</MenuItem>
            <Divider />
            <MenuItem onClick={() => run("delete")} sx={{ color: "error.main" }}>
              Delete
            </MenuItem>
          </Menu>
        </CardContent>
      </Card>
    </Container>
  );
}
