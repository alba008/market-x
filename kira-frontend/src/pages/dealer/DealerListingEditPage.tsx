import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { gql, useMutation, useQuery } from "urql";
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  Stack,
  TextField,
  Typography,
  Chip,
  CircularProgress,
} from "@mui/material";

const MY_LISTING_QUERY = gql`
  query MyListing($id: ID!) {
    myListing(listingId: $id) {
      id
      title
      price
      currency
      city
      region
      country
      description
      status
      isFeatured
      images {
        id
        imageUrl
        thumbnailUrl
        isCover
        sortOrder
      }
    }
  }
`;

const UPDATE_LISTING_MUTATION = gql`
  mutation Update($id: ID!, $input: UpdateListingInput!) {
    updateListing(listingId: $id, input: $input) {
      id
      title
      price
      currency
      city
      region
      country
      description
      status
      isFeatured
    }
  }
`;

type Img = { id: string; imageUrl?: string | null; thumbnailUrl?: string | null; isCover?: boolean | null };
type Listing = {
  id: string;
  title?: string | null;
  price?: number | null;
  currency?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  description?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  images?: Img[] | null;
};

function StatusChip({ status }: { status?: string | null }) {
  const s = (status || "").toUpperCase();
  if (s.includes("PUBLISH")) return <Chip size="small" label="Published" color="success" />;
  if (s.includes("SOLD")) return <Chip size="small" label="Sold" color="warning" />;
  return <Chip size="small" label="Draft" variant="outlined" />;
}

export default function DealerListingEditPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const listingId = id || "";

  const [{ data, fetching, error }, reexecute] = useQuery<{ myListing: Listing | null }>({
    query: MY_LISTING_QUERY,
    variables: { id: listingId },
    pause: !listingId,
    requestPolicy: "cache-and-network",
  });

  const [, doUpdate] = useMutation(UPDATE_LISTING_MUTATION);

  const listing = data?.myListing ?? null;

  const [form, setForm] = React.useState({
    title: "",
    price: "",
    currency: "USD",
    city: "",
    region: "",
    country: "Tanzania",
    description: "",
  });

  const [saving, setSaving] = React.useState(false);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    if (!listing) return;
    setForm({
      title: listing.title || "",
      price: listing.price != null ? String(listing.price) : "",
      currency: listing.currency || "USD",
      city: listing.city || "",
      region: listing.region || "",
      country: listing.country || "Tanzania",
      description: listing.description || "",
    });
  }, [listing?.id]);

  function setField(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function save() {
    setErr("");
    const p = Number(form.price);
    if (!form.title.trim()) return setErr("Title is required.");
    if (!Number.isFinite(p) || p <= 0) return setErr("Price must be valid.");

    setSaving(true);
    try {
      const res = await doUpdate({
        id: listingId,
        input: {
          title: form.title.trim(),
          price: p,
          currency: form.currency,
          city: form.city,
          region: form.region,
          country: form.country,
          description: form.description,
        },
      });

      if (res.error) throw new Error(friendlyGraphQLErrorMessage(res.error.message));
      reexecute({ requestPolicy: "network-only" });
    } catch (e: any) {
      setErr(e?.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
              Edit Listing
            </Typography>
            <StatusChip status={listing?.status} />
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Update details and manage images.
          </Typography>
          {error ? (
            <Typography color="error" sx={{ mt: 1 }}>
              {friendlyGraphQLErrorMessage(error.message)}
            </Typography>
          ) : null}
        </Box>

        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
            onClick={() => navigate("/dealer/listings")}
          >
            Back
          </Button>
          <Button
            variant="contained"
            disabled={saving}
            sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
            onClick={save}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
        </Stack>
      </Stack>

      <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2.75 }}>
          {fetching ? (
            <Stack direction="row" spacing={1.25} alignItems="center">
              <CircularProgress size={18} />
              <Typography color="text.secondary">Loading…</Typography>
            </Stack>
          ) : null}

          {err ? (
            <Typography color="error" sx={{ mt: 1.25 }}>
              {err}
            </Typography>
          ) : null}

          {listing ? (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <TextField label="Title" value={form.title} onChange={(e) => setField("title", e.target.value)} />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField label="Price" value={form.price} onChange={(e) => setField("price", e.target.value)} sx={{ flex: 1 }} />
                <TextField label="Currency" value={form.currency} onChange={(e) => setField("currency", e.target.value)} sx={{ width: { xs: "100%", sm: 180 } }} />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField label="City" value={form.city} onChange={(e) => setField("city", e.target.value)} sx={{ flex: 1 }} />
                <TextField label="Region" value={form.region} onChange={(e) => setField("region", e.target.value)} sx={{ flex: 1 }} />
              </Stack>

              <TextField label="Country" value={form.country} onChange={(e) => setField("country", e.target.value)} />

              <TextField
                label="Description"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                multiline
                minRows={4}
              />

              <Divider />

              <Typography sx={{ fontWeight: 950 }}>Images</Typography>
              <Typography variant="body2" color="text.secondary">
                For now, manage images on the Images page.
              </Typography>

              <Button
                variant="outlined"
                sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5, width: "fit-content" }}
                onClick={() => navigate(`/dealer/images?listing=${listing.id}`)}
              >
                Manage images
              </Button>
            </Stack>
          ) : (
            !fetching && <Typography color="text.secondary">Listing not found.</Typography>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
