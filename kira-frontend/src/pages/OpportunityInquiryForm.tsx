import { useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

type Props = {
  slug: string;
  apiBase: string;
};

type FormValues = {
  name: string;
  email: string;
  phone: string;
  organization: string;
  interest_type: string;
  message: string;
};

const initialValues: FormValues = {
  name: "",
  email: "",
  phone: "",
  organization: "",
  interest_type: "investment",
  message: "",
};

export default function OpportunityInquiryForm({ slug, apiBase }: Props) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");

  function update(field: keyof FormValues, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting || success) return;

    setSubmitting(true);
    setError("");

    try {
      const csrfResponse = await fetch(
        `${apiBase}/api/opportunities/csrf/`,
        { credentials: "include" }
      );

      if (!csrfResponse.ok) {
        throw new Error("Unable to initialize secure submission.");
      }

      const csrfData = await csrfResponse.json();
      const csrfToken = csrfData.csrfToken;

      if (typeof csrfToken !== "string" || !csrfToken) {
        throw new Error("Security token unavailable.");
      }

      const response = await fetch(
        `${apiBase}/api/opportunities/${encodeURIComponent(slug)}/inquire/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify(values),
        }
      );

      if (response.status === 429) {
        throw new Error(
          "Too many inquiries have been submitted. Please try again later."
        );
      }

      if (response.status === 403) {
        throw new Error(
          "Security verification failed. Please refresh and try again."
        );
      }

      if (response.status === 404) {
        throw new Error("This opportunity is no longer available.");
      }

      if (!response.ok) {
        throw new Error("Unable to submit your inquiry. Please try again.");
      }

      setSuccess(true);
      setValues(initialValues);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <Alert severity="success" sx={{ mt: 3 }}>
        Your inquiry has been received for review. Makutanoni will
        assess your request before determining the next steps.
        Submission does not guarantee access to confidential information.
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 3 }}>
      <Button
        fullWidth
        variant="contained"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        sx={{
          py: 1.6,
          fontWeight: 800,
          borderRadius: 2,
          textTransform: "none",
          justifyContent: "space-between",
        }}
      >
        {expanded ? "Close Request Form" : "Request Project Information"}
        <Box component="span" sx={{ fontSize: 20 }}>
          {expanded ? "−" : "+"}
        </Box>
      </Button>

      <Collapse in={expanded} timeout={300}>
        <Box component="form" onSubmit={handleSubmit} sx={{ pt: 3 }}>
          <Stack spacing={2.5}>
        <Typography fontWeight={800} variant="subtitle1">
          Request Project Information
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          required
          fullWidth
          label="Full name"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          inputProps={{ maxLength: 150 }}
        />

        <TextField
          required
          fullWidth
          type="email"
          label="Email address"
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          inputProps={{ maxLength: 254 }}
        />

        <TextField
          fullWidth
          label="Phone number"
          value={values.phone}
          onChange={(event) => update("phone", event.target.value)}
          inputProps={{ maxLength: 40 }}
        />

        <TextField
          fullWidth
          label="Organization or company"
          value={values.organization}
          onChange={(event) => update("organization", event.target.value)}
          inputProps={{ maxLength: 200 }}
        />

        <TextField
          select
          fullWidth
          label="Nature of interest"
          value={values.interest_type}
          onChange={(event) => update("interest_type", event.target.value)}
        >
          <MenuItem value="investment">Investment</MenuItem>
          <MenuItem value="partnership">Partnership</MenuItem>
          <MenuItem value="joint_venture">Joint Venture</MenuItem>
          <MenuItem value="acquisition">Acquisition</MenuItem>
          <MenuItem value="other">Other</MenuItem>
        </TextField>

        <TextField
          required
          fullWidth
          multiline
          minRows={4}
          label="Your message"
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          inputProps={{ maxLength: 3000 }}
          helperText="Briefly describe your interest and the information you are requesting."
        />

        <Alert severity="info" icon={false}>
          Your inquiry is subject to management review. Confidential
          documents, owner contacts, and private project information
          are not automatically disclosed.
        </Alert>

        <Button
          type="submit"
          variant="contained"
          fullWidth
          disabled={submitting}
          sx={{ py: 1.5, fontWeight: 800 }}
        >
          {submitting ? (
            <CircularProgress size={23} color="inherit" />
          ) : (
            "Submit Inquiry"
          )}
        </Button>

        <Typography variant="caption" color="text.secondary">
          Submitting an inquiry does not establish an investment
          relationship or guarantee access to project information.
        </Typography>
          </Stack>
        </Box>
      </Collapse>
    </Box>
  );
}
