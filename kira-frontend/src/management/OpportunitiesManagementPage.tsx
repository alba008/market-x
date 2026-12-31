import { useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip,
  CircularProgress, Divider, Stack, TextField, Typography,
} from "@mui/material";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import UndoOutlinedIcon from "@mui/icons-material/UndoOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import {
  Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions,
} from "@mui/material";
import {
  runOpportunityWorkflow,
  type OpportunityWorkflowAction,
} from "./opportunityWorkflowApi";
import NewOpportunityForm from "./NewOpportunityForm";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import {
  fetchManagedOpportunities,
  type ManagedOpportunity,
} from "./opportunitiesApi";

export default function OpportunitiesManagementPage() {
  const [opportunities, setOpportunities] = useState<ManagedOpportunity[]>([]);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ManagedOpportunity | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    opportunity: ManagedOpportunity;
    action: OpportunityWorkflowAction;
  } | null>(null);
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [workflowError, setWorkflowError] = useState("");
  const [workflowSuccess, setWorkflowSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setOpportunities([]);

    fetchManagedOpportunities()
      .then((data) => {
        if (active) setOpportunities(data.results);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load opportunities."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reload]);

  async function executeWorkflow() {
    if (!pendingAction || workflowBusy) return;

    const { opportunity, action } = pendingAction;

    if (opportunity.reference === "MK-GOLD-TZ-001" && action === "approve") {
      setWorkflowError("Ndaga Gold publication is disabled in this local interface.");
      setPendingAction(null);
      return;
    }

    setWorkflowBusy(true);
    setWorkflowError("");
    setWorkflowSuccess("");

    try {
      await runOpportunityWorkflow(opportunity.id, action);
      setWorkflowSuccess(
        `${opportunity.reference}: ${action === "submit"
          ? "Submitted for review."
          : action === "return"
            ? "Returned to draft."
            : "Approved and published."}`,
      );
      setPendingAction(null);
      setReload((value) => value + 1);
    } catch (err) {
      setWorkflowError(
        err instanceof Error ? err.message : "Workflow action failed.",
      );
      setPendingAction(null);
    } finally {
      setWorkflowBusy(false);
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return opportunities;

    return opportunities.filter((item) =>
      [
        item.reference,
        item.title,
        item.sector,
        item.country,
        item.region,
        item.status,
        item.visibility,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [opportunities, search]);

  const published = opportunities.filter(
    (item) => item.status === "published" && item.visibility === "public"
  ).length;

  const privateCount = opportunities.filter(
    (item) => item.visibility === "private"
  ).length;

  if (editing) {
    return (
      <NewOpportunityForm
        key={editing.id}
        opportunity={editing}
        onCancel={() => setEditing(null)}
        onCreated={() => {
          setEditing(null);
          setReload((value) => value + 1);
        }}
      />
    );
  }

  if (creating) {
    return (
      <NewOpportunityForm
        onCancel={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          setReload((value) => value + 1);
        }}
      />
    );
  }

  return (
    <Box>
      {workflowError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setWorkflowError("")}>
          {workflowError}
        </Alert>
      )}

      {workflowSuccess && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setWorkflowSuccess("")}>
          {workflowSuccess}
        </Alert>
      )}

      <Dialog
        open={Boolean(pendingAction)}
        onClose={() => {
          if (!workflowBusy) setPendingAction(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {pendingAction?.action === "approve"
            ? "Confirm Public Publication"
            : pendingAction?.action === "submit"
              ? "Submit for Review"
              : "Return to Draft"}
        </DialogTitle>

        <DialogContent>
          <DialogContentText>
            Opportunity: {pendingAction?.opportunity.reference}
          </DialogContentText>

          <Typography sx={{ mt: 2 }}>
            {pendingAction?.action === "approve"
              ? "This action will publish the opportunity and make its public listing visible to visitors. Confirm that the public description contains no confidential information."
              : pendingAction?.action === "submit"
                ? "This opportunity will be locked for review and remain private."
                : "This opportunity will return to Draft and remain private so its information can be edited."}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setPendingAction(null)}
            disabled={workflowBusy}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color={pendingAction?.action === "approve" ? "success" : "primary"}
            onClick={executeWorkflow}
            disabled={workflowBusy}
          >
            {workflowBusy ? "Processing..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={4}
      >
        <Box>
          <Typography
            variant="overline"
            sx={{ color: "#b58b35", fontWeight: 800 }}
          >
            Management Office
          </Typography>
          <Typography variant="h4" fontWeight={800}>
            Opportunity Management
          </Typography>
          <Typography color="text.secondary">
            Review business opportunities and control the publication pipeline.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            startIcon={<AddOutlinedIcon />}
            onClick={() => setCreating(true)}
            sx={{
              bgcolor: "#b58b35",
              "&:hover": { bgcolor: "#99752b" },
            }}
          >
            New Opportunity
          </Button>

          <Button
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            onClick={() => setReload((value) => value + 1)}
          >
            Refresh
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Stack alignItems="center" py={8}>
          <CircularProgress />
        </Stack>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            mb={3}
          >
            {[
              ["Total Opportunities", opportunities.length],
              ["Publicly Listed", published],
              ["Private Opportunities", privateCount],
            ].map(([label, value]) => (
              <Card
                key={String(label)}
                sx={{ flex: 1, borderRadius: 3 }}
              >
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography variant="h4" fontWeight={800}>
                    {value}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={3}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "stretch", sm: "center" }}
                  spacing={2}
                >
                  <Typography fontWeight={800}>
                    Opportunity Registry
                  </Typography>

                  <TextField
                    size="small"
                    placeholder="Search opportunities"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: <SearchOutlinedIcon sx={{ mr: 1 }} />,
                      },
                    }}
                    sx={{ minWidth: { sm: 280 } }}
                  />
                </Stack>

                <Divider />

                {filtered.length === 0 ? (
                  <Typography color="text.secondary" py={4}>
                    {opportunities.length === 0
                      ? "No opportunities registered yet."
                      : "No opportunities match your search."}
                  </Typography>
                ) : (
                  filtered.map((item) => (
                    <Box key={item.id}>
                      <Stack
                        direction={{ xs: "column", md: "row" }}
                        justifyContent="space-between"
                        alignItems={{ xs: "flex-start", md: "center" }}
                        spacing={2}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            variant="caption"
                            sx={{ color: "#b58b35", fontWeight: 800 }}
                          >
                            {item.reference}
                          </Typography>

                          <Typography variant="h6" fontWeight={800}>
                            {item.title}
                          </Typography>

                          <Typography variant="body2" color="text.secondary">
                            {item.sector.replaceAll("_", " ")} ·{" "}
                            {item.country}
                            {item.region ? `, ${item.region}` : ""}
                          </Typography>

                          <Typography variant="body2" sx={{ mt: 1 }}>
                            {item.public_summary}
                          </Typography>
                        </Box>

                        <Stack
                          direction="row"
                          spacing={1}
                          flexWrap="wrap"
                          useFlexGap
                        >
                          <Chip
                            label={item.status.replaceAll("_", " ")}
                            size="small"
                            color={
                              item.status === "published"
                                ? "success"
                                : "default"
                            }
                          />

                          <Chip
                            icon={
                              item.visibility === "private"
                                ? <LockOutlinedIcon />
                                : undefined
                            }
                            label={item.visibility}
                            size="small"
                            variant="outlined"
                          />

                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<EditOutlinedIcon />}
                              disabled={item.status !== "draft"}
                              onClick={() => setEditing(item)}
                            >
                              Edit
                            </Button>


                          {item.status === "draft" && (
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<SendOutlinedIcon />}
                              disabled={workflowBusy}
                              onClick={() => setPendingAction({
                                opportunity: item,
                                action: "submit",
                              })}
                            >
                              Submit for Review
                            </Button>
                          )}

                          {item.status === "under_review" && (
                            <>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<UndoOutlinedIcon />}
                                disabled={workflowBusy}
                                onClick={() => setPendingAction({
                                  opportunity: item,
                                  action: "return",
                                })}
                              >
                                Return to Draft
                              </Button>

                              <Button
                                size="small"
                                variant="contained"
                                color="success"
                                startIcon={<PublicOutlinedIcon />}
                                disabled={
                                  workflowBusy ||
                                  item.reference === "MK-GOLD-TZ-001"
                                }
                                onClick={() => setPendingAction({
                                  opportunity: item,
                                  action: "approve",
                                })}
                              >
                                Approve & Publish
                              </Button>
                            </>
                          )}

</Stack>
                      </Stack>

                      <Divider sx={{ mt: 3 }} />
                    </Box>
                  ))
                )}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
}
