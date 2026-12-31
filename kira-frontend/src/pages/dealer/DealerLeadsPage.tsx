// MAKUTANONI_SELLER_INBOX_READ_V1

import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import { useState } from "react";
import { useMutation, useQuery } from "urql";
import {
  MY_LEADS_QUERY,
  MARK_LEAD_READ_MUTATION,
  MARK_ALL_LEADS_READ_MUTATION,
  type Lead,
} from "../../graphql/leads";
import {
  Alert,
  Button,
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

export default function DealerLeadsPage() {
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const [, markRead] = useMutation(MARK_LEAD_READ_MUTATION);
  const [, markAllRead] = useMutation(MARK_ALL_LEADS_READ_MUTATION);

  const [{ data, fetching, error }, reload] = useQuery<{ myLeads: Lead[] }>({
    query: MY_LEADS_QUERY,
    requestPolicy: "cache-and-network",
  });

  const leads = data?.myLeads ?? [];
  const hasUnread = leads.some((lead) => !lead.isRead);

  const updateReadStatus = async (leadId?: string) => {
    if (busy) return;

    setBusy(true);
    setActionError("");

    try {
      const result = leadId
        ? await markRead({ leadId })
        : await markAllRead({});

      const success = leadId
        ? result.data?.markLeadRead
        : result.data?.markAllLeadsRead;

      if (result.error || success !== true) {
        throw new Error(
          result.error?.message || "Unable to update read status."
        );
      }

      reload({ requestPolicy: "network-only" });
      window.dispatchEvent(new Event("makutanoni:leads-changed"));
    } catch (err) {
      setActionError(
        friendlyGraphQLErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to update inquiry."
        )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
        Leads
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
        New inquiries from customers. Respond quickly to increase conversions.
      </Typography>

      <Stack
        direction="row"
        justifyContent="flex-end"
        sx={{ mb: 2 }}
      >
        <Button
          disabled={busy || !hasUnread}
          onClick={() => void updateReadStatus()}
          sx={{ textTransform: "none", color: "#16805c" }}
        >
          Mark all as read
        </Button>
      </Stack>

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      )}

      {error ? (
        <Typography color="error" sx={{ mb: 2 }}>
          {friendlyGraphQLErrorMessage(error.message)}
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
                  sx={{
                    borderRadius: 2.5,
                    border: "1px solid",
                    borderColor: l.isRead ? "divider" : "#16805c55",
                    bgcolor: l.isRead ? "background.paper" : "#16805c08",
                  }}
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
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ mt: 2 }}
                    >
                      <Chip
                        size="small"
                        label={l.isRead ? "Read" : "Unread"}
                        color={l.isRead ? "default" : "success"}
                        variant="outlined"
                      />

                      {!l.isRead && (
                        <Button
                          size="small"
                          disabled={busy}
                          onClick={() => void updateReadStatus(l.id)}
                          sx={{
                            textTransform: "none",
                            color: "#16805c",
                          }}
                        >
                          Mark as read
                        </Button>
                      )}
                    </Stack>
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
