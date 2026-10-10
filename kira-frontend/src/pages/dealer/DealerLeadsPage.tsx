import { gql, useQuery } from "urql";
import {
  Box,
  Card,
  CardContent,
  Container,
  Divider,
  Stack,
  Typography,
  CircularProgress,
  Chip,
} from "@mui/material";

const MY_LEADS_QUERY = gql`
  query MyLeads {
    myLeads {
      id
      createdAt
      name
      phone
      email
      message
      source
      listing {
        id
        title
      }
    }
  }
`;

type Lead = {
  id: string;
  createdAt: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  source?: string | null;
  listing?: { id: string; title?: string | null } | null;
};

export default function DealerLeadsPage() {
  const [{ data, fetching, error }] = useQuery<{ myLeads: Lead[] }>({
    query: MY_LEADS_QUERY,
    requestPolicy: "cache-and-network",
  });

  const leads = data?.myLeads ?? [];

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
        Leads
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
        New inquiries from customers. Respond quickly to increase conversions.
      </Typography>

      {error ? (
        <Typography color="error" sx={{ mb: 2 }}>
          {error.message}
        </Typography>
      ) : null}

      <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2.5 }}>
          {fetching ? (
            <Stack direction="row" spacing={1.25} alignItems="center">
              <CircularProgress size={18} />
              <Typography color="text.secondary">Loading…</Typography>
            </Stack>
          ) : null}

          <Divider sx={{ my: 2 }} />

          {!fetching && leads.length === 0 ? (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <Typography sx={{ fontWeight: 950, fontSize: 18 }}>No leads yet</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Once your listings are live, customer inquiries will appear here.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.25}>
              {leads.map((l) => (
                <Card
                  key={l.id}
                  elevation={0}
                  sx={{ borderRadius: 2.5, border: "1px solid", borderColor: "divider" }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 950 }} noWrap>
                          {l.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                          {l.listing?.title ? `Listing: ${l.listing.title}` : "Listing: —"}
                        </Typography>

                        <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap">
                          {l.phone ? <Chip size="small" label={`☎ ${l.phone}`} variant="outlined" /> : null}
                          {l.email ? <Chip size="small" label={`✉ ${l.email}`} variant="outlined" /> : null}
                          {l.source ? <Chip size="small" label={`Source: ${l.source}`} variant="outlined" /> : null}
                        </Stack>
                      </Box>

                      <Chip size="small" label={new Date(l.createdAt).toLocaleString()} variant="outlined" />
                    </Stack>

                    {l.message ? (
                      <Typography sx={{ mt: 1.25 }} color="text.secondary">
                        {l.message}
                      </Typography>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
