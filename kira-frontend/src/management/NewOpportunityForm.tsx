import { useState, type FormEvent } from "react";
import { updateOpportunity } from "./updateOpportunityApi";
import type { ManagedOpportunity } from "./opportunitiesApi";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Chip,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import {
  createOpportunity,
  type NewOpportunity,
} from "./createOpportunityApi";

const initialValues: NewOpportunity = {
  reference: "",
  title: "",
  slug: "",
  sector: "minerals",
  opportunity_type: "investment",
  country: "Tanzania",
  region: "",
  public_summary: "",
  public_description: "",
};

type Props = {
  onCreated: () => void;
  onCancel: () => void;
  opportunity?: ManagedOpportunity;
};

export default function NewOpportunityForm({
  onCreated,
  onCancel,
  opportunity,
}: Props) {
  const editing = Boolean(opportunity);

  const [values, setValues] = useState<NewOpportunity>(() => ({
    ...initialValues,
    ...(opportunity
      ? {
          reference: opportunity.reference,
          title: opportunity.title,
          slug: opportunity.slug,
          sector: opportunity.sector,
          opportunity_type: opportunity.opportunity_type,
          country: opportunity.country,
          region: opportunity.region,
          public_summary: opportunity.public_summary,
          public_description: opportunity.public_description,
        }
      : {}),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (field: keyof NewOpportunity, value: string) => {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (opportunity) {
        await updateOpportunity(opportunity.id, values);
      } else {
        await createOpportunity(values);
      }
      onCreated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save opportunity."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      sx={{ maxWidth: 850 }}
    >
      <Stack spacing={3}>
        <Box>
          <Typography
            variant="overline"
            sx={{ color: "#b58b35", fontWeight: 800 }}
          >
            Management Office
          </Typography>

          <Typography variant="h4" fontWeight={800}>
            {editing ? "Edit Opportunity" : "New Opportunity"}
          </Typography>

          <Typography color="text.secondary">
            {editing
              ? "Update the project information in the management registry."
              : "Register a new investment or business opportunity."}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Chip
            label={opportunity?.status ?? "Draft"}
            size="small"
          />
          <Chip
            icon={<LockOutlinedIcon />}
            label={opportunity?.visibility ?? "Private"}
            size="small"
            variant="outlined"
          />
        </Stack>

        <Alert severity="info">
          {editing
            ? "You are editing existing project information. Publication status and visibility cannot be changed here."
            : "This opportunity will be saved privately. It will not appear in the public marketplace until separately reviewed and published by authorized management."}
        </Alert>

        {error && <Alert severity="error">{error}</Alert>}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            label="Opportunity Reference"
            value={values.reference}
            onChange={(event) =>
              update("reference", event.target.value)
            }
            placeholder="MK-AGRI-TZ-002"
            required
            fullWidth
            inputProps={{ maxLength: 50 }}
          />

          <TextField
            label="Project Title"
            value={values.title}
            onChange={(event) =>
              update("title", event.target.value)
            }
            required
            fullWidth
            inputProps={{ maxLength: 255 }}
          />
        </Stack>

        <TextField
          label="URL Slug"
          value={values.slug}
          onChange={(event) =>
            update("slug", event.target.value)
          }
          helperText="Lowercase letters, numbers, and hyphens. Example: tanzania-agriculture-project"
          required
          fullWidth
          inputProps={{ maxLength: 255 }}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            select
            label="Sector"
            value={values.sector}
            onChange={(event) =>
              update("sector", event.target.value)
            }
            fullWidth
          >
            <MenuItem value="minerals">Minerals & Mining</MenuItem>
            <MenuItem value="energy">Energy</MenuItem>
            <MenuItem value="agriculture">Agriculture</MenuItem>
            <MenuItem value="real_estate">Real Estate</MenuItem>
            <MenuItem value="industrial">Industrial Assets</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>

          <TextField
            select
            label="Opportunity Type"
            value={values.opportunity_type}
            onChange={(event) =>
              update("opportunity_type", event.target.value)
            }
            fullWidth
          >
            <MenuItem value="investment">Investment</MenuItem>
            <MenuItem value="partnership">Partnership</MenuItem>
            <MenuItem value="sale">Asset / Project Sale</MenuItem>
            <MenuItem value="joint_venture">Joint Venture</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            label="Country"
            value={values.country}
            onChange={(event) =>
              update("country", event.target.value)
            }
            required
            fullWidth
            inputProps={{ maxLength: 100 }}
          />

          <TextField
            label="Region"
            value={values.region}
            onChange={(event) =>
              update("region", event.target.value)
            }
            fullWidth
            inputProps={{ maxLength: 150 }}
          />
        </Stack>

        <TextField
          label="Public Summary"
          value={values.public_summary}
          onChange={(event) =>
            update("public_summary", event.target.value)
          }
          helperText="Use non-confidential wording suitable for future public review."
          multiline
          minRows={3}
          required
          fullWidth
        />

        <TextField
          label="Public Description"
          value={values.public_description}
          onChange={(event) =>
            update("public_description", event.target.value)
          }
          helperText="Do not include owner contacts, confidential assay data, exact coordinates, or private commercial terms."
          multiline
          minRows={5}
          fullWidth
        />

        <Stack direction="row" spacing={2} flexWrap="wrap">
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={
              saving
                ? <CircularProgress size={18} />
                : <SaveOutlinedIcon />
            }
            sx={{
              bgcolor: "#b58b35",
              "&:hover": { bgcolor: "#99752b" },
            }}
          >
            {saving
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Save Private Draft"}
          </Button>

          <Button
            type="button"
            variant="outlined"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
