// MAKUTANONI_NOTIFICATION_CENTRE_V1

import { useState } from "react";
import { useMutation, useQuery } from "urql";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";

import MailOutlineIcon from "@mui/icons-material/MailOutline";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import {
  MY_LEADS_QUERY,
  MARK_LEAD_READ_MUTATION,
  MARK_ALL_LEADS_READ_MUTATION,
  type Lead,
} from "../../graphql/leads";

import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";

const accent = "#16805c";

export default function DealerNotificationsPage() {
  const navigate = useNavigate();

  const [selected, setSelected] = useState<Lead | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const [{ data, fetching, error }, reload] = useQuery<{
    myLeads: Lead[];
  }>({
    query: MY_LEADS_QUERY,
    requestPolicy: "cache-and-network",
  });

  const [, markRead] = useMutation(MARK_LEAD_READ_MUTATION);
  const [, markAllRead] = useMutation(MARK_ALL_LEADS_READ_MUTATION);

  const leads = data?.myLeads ?? [];
  const hasUnread = leads.some((lead) => !lead.isRead);

  const refresh = () => {
    reload({ requestPolicy: "network-only" });
    window.dispatchEvent(new Event("makutanoni:leads-changed"));
  };

  const openLead = async (lead: Lead) => {
    if (busy) return;

    setActionError("");
    setSelected(lead);

    if (lead.isRead) return;

    setBusy(true);

    try {
      const result = await markRead({ leadId: lead.id });

      if (result.error || result.data?.markLeadRead !== true) {
        throw new Error(
          result.error?.message || "Unable to mark inquiry as read."
        );
      }

      setSelected((current) =>
        current?.id === lead.id
          ? { ...current, isRead: true }
          : current
      );

      refresh();
    } catch (err) {
      setActionError(
        friendlyGraphQLErrorMessage(
          err instanceof Error ? err.message : "Unable to update inquiry."
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const readAll = async () => {
    if (busy) return;

    setBusy(true);
    setActionError("");

    try {
      const result = await markAllRead({});

      if (result.error || result.data?.markAllLeadsRead !== true) {
        throw new Error(
          result.error?.message || "Unable to mark notifications as read."
        );
      }

      refresh();
    } catch (err) {
      setActionError(
        friendlyGraphQLErrorMessage(
          err instanceof Error ? err.message : "Unable to update notifications."
        )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container
      maxWidth="sm"
      sx={{ pt: { xs: 5, md: 8 }, pb: { xs: 12, md: 6 } }}
    >
      <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.6 }}>
        Notifications
      </Typography>

      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
        Stay updated on your marketplace activity.
      </Typography>

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography sx={{ fontWeight: 700 }}>
          Recent activity
        </Typography>

        <Button
          disabled={busy || !hasUnread}
          onClick={() => void readAll()}
          sx={{ textTransform: "none", color: accent }}
        >
          Mark all as read
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {friendlyGraphQLErrorMessage(error.message)}
          <Button onClick={refresh}>Retry</Button>
        </Alert>
      )}

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      )}

      {fetching && !data && (
        <Box sx={{ py: 5, textAlign: "center" }}>
          <CircularProgress size={26} />
        </Box>
      )}

      {!fetching && !error && leads.length === 0 && (
        <Card variant="outlined" sx={{ p: 5, borderRadius: 3, textAlign: "center" }}>
          <MailOutlineIcon sx={{ fontSize: 36, color: "text.secondary" }} />
          <Typography sx={{ mt: 1, fontWeight: 800 }}>
            No notifications yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            New customer inquiries will appear here.
          </Typography>
        </Card>
      )}

      <Stack spacing={1.25}>
        {leads.map((lead) => (
          <Card
            key={lead.id}
            variant="outlined"
            sx={{
              borderRadius: 2.5,
              borderColor: lead.isRead ? "divider" : "#16805c55",
              bgcolor: lead.isRead ? "background.paper" : "#16805c08",
            }}
          >
            <Button
              fullWidth
              disabled={busy}
              onClick={() => void openLead(lead)}
              sx={{
                p: 2,
                textAlign: "left",
                justifyContent: "flex-start",
                textTransform: "none",
                color: "text.primary",
              }}
            >
              <Avatar
                sx={{
                  mr: 1.5,
                  bgcolor: lead.isRead ? "#eeeeee" : "#16805c15",
                  color: lead.isRead ? "text.secondary" : accent,
                }}
              >
                {lead.isRead ? <DraftsOutlinedIcon /> : <MailOutlineIcon />}
              </Avatar>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: lead.isRead ? 600 : 800 }}>
                  {lead.isRead ? "Buyer inquiry" : "New buyer inquiry"}
                </Typography>

                <Typography variant="body2" noWrap>
                  {lead.listing?.title || "Marketplace inquiry"}
                </Typography>

                <Typography variant="body2" color="text.secondary" noWrap>
                  {lead.name}
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  {new Date(lead.createdAt).toLocaleString()}
                  {lead.isRead ? " · Read" : ""}
                </Typography>
              </Box>

              {!lead.isRead && (
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: accent,
                    mx: 1,
                    flexShrink: 0,
                  }}
                />
              )}

              <ChevronRightIcon color="action" />
            </Button>
          </Card>
        ))}
      </Stack>

      <Stack spacing={1} sx={{ mt: 3 }}>
        <Button
          variant="outlined"
          onClick={() => navigate("/dealer/leads")}
          sx={{ textTransform: "none", borderRadius: 2.5 }}
        >
          View seller inbox
        </Button>

        <Button
          onClick={() => navigate("/dashboard")}
          sx={{ textTransform: "none", color: "text.secondary" }}
        >
          Back to dashboard
        </Button>
      </Stack>

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Buyer inquiry
        </DialogTitle>

        <DialogContent dividers>
          {selected && (
            <Stack spacing={1.5}>
              {actionError && (
                <Alert severity="error">{actionError}</Alert>
              )}

              <Typography sx={{ fontWeight: 800 }}>
                {selected.listing?.title || "Marketplace inquiry"}
              </Typography>

              <Typography>
                From: {selected.name}
              </Typography>

              {selected.phone && (
                <Typography>Phone: {selected.phone}</Typography>
              )}

              {selected.email && (
                <Typography>Email: {selected.email}</Typography>
              )}

              <Typography variant="body2" color="text.secondary">
                {new Date(selected.createdAt).toLocaleString()}
              </Typography>

              <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {selected.message || "No additional message."}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                {busy ? "Updating read status..." : selected.isRead ? "Read" : "Unread"}
              </Typography>
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSelected(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
