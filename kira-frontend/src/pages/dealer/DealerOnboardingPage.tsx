import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { gql, useMutation } from "urql";
import { Button, Card, CardContent, Container, Stack, TextField, Typography } from "@mui/material";

const BECOME_DEALER_MUTATION = gql`
  mutation BecomeDealer($input: DealerProfileInput!) {
    becomeDealer(input: $input) {
      id
      dealershipName
      isVerified
    }
  }
`;

export default function DealerOnboardingPage() {
  const navigate = useNavigate();
  const [, doBecome] = useMutation(BECOME_DEALER_MUTATION);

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

  function setField(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function submit() {
    setErr("");
    if (!form.dealershipName.trim()) return setErr("Please enter your seller or business name.");

    setSaving(true);
    try {
      const res = await doBecome({ input: { ...form, dealershipName: form.dealershipName.trim() } });
      if (res.error) throw new Error(friendlyGraphQLErrorMessage(res.error.message));
      navigate("/dealer/sell-studio", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "We could not create your seller profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 950 }}>
            Create your seller profile
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Tell buyers a little about yourself or your business.
          </Typography>

          {err ? (
            <Typography color="error" sx={{ mt: 1.5 }}>
              {err}
            </Typography>
          ) : null}

          <Stack spacing={2} sx={{ mt: 3 }}>
            <TextField
              label="Seller or business name *"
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
            <TextField label="Bio" value={form.bio} onChange={(e) => setField("bio", e.target.value)} multiline minRows={4} />

            <Button
              variant="contained"
              size="large"
              disabled={saving}
              onClick={submit}
              sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
            >
              {saving ? "Saving..." : "Start selling"}
            </Button>

            <Button
              variant="outlined"
              onClick={() => navigate("/")}
              sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
            >
              Back home
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}
