import { useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip,
  CircularProgress, Divider, Stack, TextField, Typography,
} from "@mui/material";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import {
  fetchInvestorInquiries,
  type InvestorInquiry,
} from "./inquiriesApi";

export default function InvestorInquiriesPage() {
  const [inquiries, setInquiries] = useState<InvestorInquiry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setInquiries([]);

    fetchInvestorInquiries()
      .then((data) => {
        if (active) setInquiries(data.results);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load investor inquiries."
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

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return inquiries;

    return inquiries.filter((inquiry) =>
      [
        inquiry.name,
        inquiry.email,
        inquiry.organization,
        inquiry.opportunity.reference,
        inquiry.opportunity.title,
        inquiry.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [inquiries, search]);

  return (
    <Box>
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
            Investor Inquiries
          </Typography>
          <Typography color="text.secondary">
            Review incoming investor interest and business opportunities.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshOutlinedIcon />}
          onClick={() => setReload((value) => value + 1)}
        >
          Refresh
        </Button>
      </Stack>

      {loading ? (
        <Stack alignItems="center" py={8}>
          <CircularProgress />
        </Stack>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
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
                  Inquiries ({inquiries.length})
                </Typography>

                <TextField
                  size="small"
                  placeholder="Search inquiries"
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
                  {inquiries.length === 0
                    ? "No investor inquiries received yet."
                    : "No inquiries match your search."}
                </Typography>
              ) : (
                filtered.map((inquiry) => (
                  <Box key={inquiry.id}>
                    <Stack
                      direction={{ xs: "column", md: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "flex-start", md: "center" }}
                      spacing={2}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={800}>
                          {inquiry.name}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {inquiry.email}
                          {inquiry.organization
                            ? ` · ${inquiry.organization}`
                            : ""}
                        </Typography>

                        <Typography variant="body2" sx={{ mt: 1 }}>
                          {inquiry.opportunity.reference} ·{" "}
                          {inquiry.opportunity.title}
                        </Typography>

                        <Typography
                          variant="body2"
                          sx={{ mt: 1, whiteSpace: "pre-wrap" }}
                        >
                          {inquiry.message}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", mt: 1 }}
                        >
                          Received:{" "}
                          {new Date(inquiry.created_at).toLocaleString()}
                        </Typography>
                      </Box>

                      <Chip
                        label={inquiry.status.replaceAll("_", " ")}
                        size="small"
                        variant="outlined"
                      />
                    </Stack>

                    <Divider sx={{ mt: 3 }} />
                  </Box>
                ))
              )}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
