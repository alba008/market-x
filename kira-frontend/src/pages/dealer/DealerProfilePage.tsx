import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import * as React from "react";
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

const MY_DEALER_PROFILE_QUERY = gql`
  query MyDealerProfile {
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

const UPSERT_DEALER_PROFILE_MUTATION = gql`
  mutation UpsertDealerProfile($input: DealerProfileInput!) {
    upsertDealerProfile(input: $input) {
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

type Dealer = {
  id: string;
  dealershipName: string;
  phone?: string | null;
  whatsapp?: string | null;
  emailPublic?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  bio?: string | null;
  isVerified?: boolean | null;
};

export default function DealerProfilePage() {
  const [{ data, fetching, error }, reexecute] = useQuery<{ myDealerProfile: Dealer | null }>({
    query: MY_DEALER_PROFILE_QUERY,
    requestPolicy: "cache-and-network",
  });

  const [, doUpsert] = useMutation(UPSERT_DEALER_PROFILE_MUTATION);

  const dealer = data?.myDealerProfile ?? null;

  const [form, setForm] = React.useState({
    dealershipName: "",
    phone: "",
    whatsapp: "",
    emailPublic: "",
    city: "",
    region: "",
    country: "Tanzania",
    bio: "",
  });

  const [saving, setSaving] = React.useState(false);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    if (!dealer) return;
    setForm({
      dealershipName: dealer.dealershipName || "",
      phone: dealer.phone || "",
      whatsapp: dealer.whatsapp || "",
      emailPublic: dealer.emailPublic || "",
      city: dealer.city || "",
      region: dealer.region || "",
      country: dealer.country || "Tanzania",
      bio: dealer.bio || "",
    });
  }, [dealer?.id]);

  function setField(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function save() {
    setErr("");
    if (!form.dealershipName.trim()) return setErr("Dealership name is required.");

    setSaving(true);
    try {
      const res = await doUpsert({ input: { ...form, dealershipName: form.dealershipName.trim() } });
      if (res.error) throw new Error(friendlyGraphQLErrorMessage(res.error.message));
      reexecute({ requestPolicy: "network-only" });
    } catch (e: any) {
      setErr(e?.message || "Failed to save profile.");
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
              Dealer Profile
            </Typography>
            <Chip
              size="small"
              label={dealer?.isVerified ? "Verified" : "Not verified"}
              color={dealer?.isVerified ? "success" : "warning"}
              sx={{ fontWeight: 900 }}
            />
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Update dealership information and public contact details.
          </Typography>
        </Box>

        <Button
          variant="contained"
          disabled={saving}
          sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
          onClick={save}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </Stack>

      {error ? (
        <Typography color="error" sx={{ mb: 2 }}>
          {friendlyGraphQLErrorMessage(error.message)}
        </Typography>
      ) : null}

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

          <Divider sx={{ my: 2 }} />

          <Stack spacing={2}>
            <TextField
              label="Dealership name *"
              value={form.dealershipName}
              onChange={(e) => setField("dealershipName", e.target.value)}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="Phone" value={form.phone} onChange={(e) => setField("phone", e.target.value)} sx={{ flex: 1 }} />
              <TextField label="WhatsApp" value={form.whatsapp} onChange={(e) => setField("whatsapp", e.target.value)} sx={{ flex: 1 }} />
            </Stack>

            <TextField label="Public email" value={form.emailPublic} onChange={(e) => setField("emailPublic", e.target.value)} />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="City" value={form.city} onChange={(e) => setField("city", e.target.value)} sx={{ flex: 1 }} />
              <TextField label="Region" value={form.region} onChange={(e) => setField("region", e.target.value)} sx={{ flex: 1 }} />
            </Stack>

            <TextField label="Country" value={form.country} onChange={(e) => setField("country", e.target.value)} />

            <TextField
              label="Bio"
              value={form.bio}
              onChange={(e) => setField("bio", e.target.value)}
              multiline
              minRows={4}
            />
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}
