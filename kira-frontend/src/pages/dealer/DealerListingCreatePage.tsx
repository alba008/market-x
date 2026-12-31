import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
// src/pages/DealerListingCreatePage.tsx
import * as React from "react";
import { useNavigate } from "react-router-dom";
import { gql, useMutation, useQuery } from "urql";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";

const CATEGORIES_QUERY = gql`
  query Categories {
    categories {
      id
      name
      slug
      icon
      isActive
      sortOrder
      subcategories {
        id
        name
        slug
        icon
        isActive
        sortOrder
      }
    }
  }
`;

const CATEGORY_ATTRIBUTES_QUERY = gql`
  query CategoryAttributes($categorySlug: String!) {
    categoryAttributes(categorySlug: $categorySlug) {
      id
      key
      label
      dataType
      choices
      isFilterable
      isRequired
      sortOrder
    }
  }
`;

const CREATE_LISTING_MUTATION = gql`
  mutation CreateListing($input: CreateListingInput!) {
    createListing(input: $input) {
      id
      status
    }
  }
`;

type Category = {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  subcategories?: Category[];
};

type Attr = {
  id: string;
  key: string;
  label: string;
  dataType: string;
  choices?: any;
  isFilterable?: boolean;
  isRequired?: boolean;
  sortOrder?: number;
};

const CARD_BG = "rgba(255,255,255,.045)";
const CARD_BORDER = "rgba(255,255,255,.12)";
const GOLD = "#f5deb3";

function normalizeDataType(dataType?: string) {
  return String(dataType || "").toLowerCase();
}

function parseChoices(choices: any): string[] {
  if (!choices) return [];
  if (Array.isArray(choices)) return choices.map(String).filter(Boolean);
  if (typeof choices === "string") {
    try {
      const parsed = JSON.parse(choices);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return choices
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    }
  }
  if (typeof choices === "object") {
    return Object.values(choices).map(String).filter(Boolean);
  }
  return [];
}

function toAttrValue(dataType: string, raw: string) {
  const t = normalizeDataType(dataType);
  if (t.includes("int") || t.includes("float") || t.includes("number") || t.includes("decimal")) {
    const n = Number(raw);
    return Number.isFinite(n) ? n : raw;
  }
  if (t.includes("bool")) {
    return raw === "true" || raw === "1" || raw.toLowerCase() === "yes";
  }
  return raw;
}

function cleanMoneyInput(value: string) {
  return value.replace(/[^-\uFFFF\d.]/g, "").replace(/(\..*)\./g, "$1");
}

function SelectedBadge({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <Box sx={{ position: "absolute", right: 12, top: 12, color: GOLD }}>
      <CheckCircleRoundedIcon />
    </Box>
  );
}

export default function DealerListingCreatePage() {
  const navigate = useNavigate();

  const [{ data: catData, fetching: catLoading, error: catErr }] = useQuery<{ categories: Category[] }>({
    query: CATEGORIES_QUERY,
    requestPolicy: "cache-and-network",
  });

  const categories = React.useMemo(() => catData?.categories ?? [], [catData?.categories]);

  const [parentSlug, setParentSlug] = React.useState("");
  const [subcategorySlug, setSubcategorySlug] = React.useState("");

  const selectedParent = React.useMemo(
    () => categories.find((c) => c.slug === parentSlug) || null,
    [categories, parentSlug]
  );

  const subcategories = React.useMemo(
    () => (selectedParent?.subcategories || []).filter((s) => s?.isActive !== false),
    [selectedParent]
  );

  const finalCategorySlug = subcategorySlug || parentSlug;

  const [{ data: attrData, fetching: attrLoading, error: attrErr }] = useQuery<{ categoryAttributes: Attr[] }>({
    query: CATEGORY_ATTRIBUTES_QUERY,
    variables: { categorySlug: finalCategorySlug },
    pause: !finalCategorySlug,
    requestPolicy: "cache-and-network",
  });

  const attrs = React.useMemo(
    () => [...(attrData?.categoryAttributes ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [attrData?.categoryAttributes]
  );

  const [, doCreate] = useMutation(CREATE_LISTING_MUTATION);

  const [title, setTitle] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [currency, setCurrency] = React.useState("USD");
  const [city, setCity] = React.useState("");
  const [region, setRegion] = React.useState("");
  const [country, setCountry] = React.useState("Tanzania");
  const [description, setDescription] = React.useState("");
  const [attrValues, setAttrValues] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [err, setErr] = React.useState("");

  const activeStep = !parentSlug ? 0 : subcategories.length > 0 && !subcategorySlug ? 1 : !title.trim() || !price ? 2 : 3;

  function chooseParent(slug: string) {
    setParentSlug(slug);
    setSubcategorySlug("");
    setAttrValues({});
  }

  function chooseSubcategory(slug: string) {
    setSubcategorySlug(slug);
    setAttrValues({});
  }

  function setAttr(key: string, val: string) {
    setAttrValues((prev) => ({ ...prev, [key]: val }));
  }

  async function onSubmit() {
    setErr("");

    if (!parentSlug) return setErr("Please choose a main category.");
    if (subcategories.length > 0 && !subcategorySlug) return setErr("Please choose a subcategory.");
    if (!finalCategorySlug) return setErr("Please choose a category.");
    if (!title.trim()) return setErr("Title is required.");

    const p = Number(price);
    if (!Number.isFinite(p) || p <= 0) return setErr("Price must be a valid number.");

    for (const a of attrs) {
      if (a.isRequired && !(attrValues[a.key] || "").trim()) {
        return setErr(`Missing required detail: ${a.label}`);
      }
    }

    const attributes = attrs
      .map((a) => {
        const raw = (attrValues[a.key] || "").trim();
        if (!raw) return null;
        return { key: a.key, value: toAttrValue(a.dataType, raw) };
      })
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await doCreate({
        input: {
          categorySlug: finalCategorySlug,
          title: title.trim(),
          price: p,
          currency,
          city: city.trim(),
          region: region.trim(),
          country: country.trim() || "Tanzania",
          description: description.trim(),
          attributes,
        },
      });

      if (res.error) throw new Error(friendlyGraphQLErrorMessage(res.error.message));

      const id = res.data?.createListing?.id;
      if (!id) throw new Error("Listing was created, but no listing ID was returned.");

      navigate(`/dealer/listings/${id}/edit`);
    } catch (e: any) {
      setErr(e?.message || "Failed to create listing.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top left, rgba(245,222,179,.12), transparent 35%), linear-gradient(180deg, #0b0b0d, #111217)",
        color: "#fff",
        py: { xs: 3, md: 5 },
      }}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={2} sx={{ mb: 3 }}>
          <Box>
            <Typography sx={{ fontSize: { xs: 28, md: 40 }, fontWeight: 1000, letterSpacing: -1 }}>
              Create a New Listing
            </Typography>
            <Typography sx={{ mt: 0.75, color: "rgba(255,255,255,.68)", fontWeight: 600 }}>
              Choose the right category first. We will only show the details buyers need for that item.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<ArrowBackRoundedIcon />}
            onClick={() => navigate("/dealer/listings")}
            sx={{
              borderRadius: 999,
              color: GOLD,
              borderColor: "rgba(245,222,179,.35)",
              fontWeight: 900,
              textTransform: "none",
              alignSelf: { xs: "flex-start", sm: "center" },
            }}
          >
            Back to listings
          </Button>
        </Stack>

        <Card
          elevation={0}
          sx={{
            borderRadius: { xs: 3, md: 5 },
            bgcolor: "rgba(255,255,255,.045)",
            border: "1px solid rgba(255,255,255,.12)",
            boxShadow: "0 30px 90px rgba(0,0,0,.35)",
            overflow: "hidden",
          }}
        >
          <CardContent sx={{ p: { xs: 2, md: 3.5 } }}>
            <Stepper activeStep={activeStep} alternativeLabel sx={{ display: { xs: "none", md: "flex" }, mb: 4 }}>
              <Step><StepLabel>Category</StepLabel></Step>
              <Step><StepLabel>Subcategory</StepLabel></Step>
              <Step><StepLabel>Basic Info</StepLabel></Step>
              <Step><StepLabel>Details</StepLabel></Step>
            </Stepper>

            {err ? <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>{err}</Alert> : null}
            {catErr ? <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>{catErr.message}</Alert> : null}
            {attrErr ? <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>{attrErr.message}</Alert> : null}

            <Stack spacing={4}>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <CategoryRoundedIcon sx={{ color: GOLD }} />
                  <Typography sx={{ fontSize: 20, fontWeight: 1000 }}>1. Choose main category</Typography>
                </Stack>

                {catLoading ? (
                  <Stack alignItems="center" sx={{ py: 4 }}><CircularProgress /></Stack>
                ) : (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "repeat(2, minmax(0, 1fr))",
                        sm: "repeat(3, minmax(0, 1fr))",
                        md: "repeat(4, minmax(0, 1fr))",
                      },
                      gap: 1.4,
                    }}
                  >
                    {categories.map((cat) => {
                      const active = parentSlug === cat.slug;
                      return (
                        <Box
                          key={cat.slug}
                          onClick={() => chooseParent(cat.slug)}
                          sx={{
                            position: "relative",
                            cursor: "pointer",
                            p: { xs: 1.5, md: 2 },
                            minHeight: 104,
                            borderRadius: 4,
                            bgcolor: active ? "rgba(245,222,179,.14)" : CARD_BG,
                            border: active ? "1px solid rgba(245,222,179,.5)" : `1px solid ${CARD_BORDER}`,
                            transition: "all .18s ease",
                            "&:hover": {
                              transform: "translateY(-2px)",
                              bgcolor: "rgba(245,222,179,.10)",
                              borderColor: "rgba(245,222,179,.35)",
                            },
                          }}
                        >
                          <SelectedBadge active={active} />
                          <Typography sx={{ fontWeight: 1000, fontSize: { xs: 15, md: 17 }, pr: 3 }}>{cat.name}</Typography>
                          <Typography sx={{ mt: 1, color: "rgba(255,255,255,.58)", fontSize: 12, fontWeight: 700 }}>
                            {(cat.subcategories || []).length} subcategories
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>

              {parentSlug ? (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                    <Inventory2RoundedIcon sx={{ color: GOLD }} />
                    <Typography sx={{ fontSize: 20, fontWeight: 1000 }}>2. Choose subcategory</Typography>
                  </Stack>

                  {subcategories.length > 0 ? (
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, minmax(0, 1fr))",
                          sm: "repeat(3, minmax(0, 1fr))",
                          md: "repeat(5, minmax(0, 1fr))",
                        },
                        gap: 1.2,
                      }}
                    >
                      {subcategories.map((sub) => {
                        const active = subcategorySlug === sub.slug;
                        return (
                          <Chip
                            key={sub.slug}
                            label={sub.name}
                            clickable
                            onClick={() => chooseSubcategory(sub.slug)}
                            sx={{
                              height: 48,
                              borderRadius: 999,
                              fontWeight: 950,
                              color: active ? "#111" : "#fff",
                              bgcolor: active ? GOLD : "rgba(255,255,255,.06)",
                              border: active ? "1px solid rgba(245,222,179,.6)" : "1px solid rgba(255,255,255,.12)",
                              "&:hover": { bgcolor: active ? GOLD : "rgba(245,222,179,.14)" },
                            }}
                          />
                        );
                      })}
                    </Box>
                  ) : (
                    <Alert severity="info" sx={{ borderRadius: 3 }}>
                      This category has no subcategories yet. The listing will be saved directly under {selectedParent?.name}.
                    </Alert>
                  )}
                </Box>
              ) : null}

              <Divider sx={{ borderColor: "rgba(255,255,255,.10)" }} />

              <Box>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <PaymentsRoundedIcon sx={{ color: GOLD }} />
                  <Typography sx={{ fontSize: 20, fontWeight: 1000 }}>3. Basic listing information</Typography>
                </Stack>

                <Stack spacing={2}>
                  <TextField
                    label="Listing title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Example: Toyota RAV4 2016 AWD"
                    fullWidth
                  />

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      label="Price"
                      value={price}
                      onChange={(e) => setPrice(cleanMoneyInput(e.target.value))}
                      inputMode="decimal"
                      fullWidth
                    />

                    <FormControl sx={{ minWidth: { xs: "100%", sm: 180 } }}>
                      <InputLabel>Currency</InputLabel>
                      <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                        <MenuItem value="USD">USD</MenuItem>
                        <MenuItem value="TZS">TZS</MenuItem>
                        <MenuItem value="EUR">EUR</MenuItem>
                      </Select>
                    </FormControl>
                  </Stack>

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField label="City" value={city} onChange={(e) => setCity(e.target.value)} fullWidth />
                    <TextField label="Region" value={region} onChange={(e) => setRegion(e.target.value)} fullWidth />
                  </Stack>

                  <TextField label="Country" value={country} onChange={(e) => setCountry(e.target.value)} fullWidth />

                  <TextField
                    label="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    multiline
                    minRows={4}
                    placeholder="Describe condition, features, delivery options, ownership details, etc."
                    fullWidth
                  />
                </Stack>
              </Box>

              <Divider sx={{ borderColor: "rgba(255,255,255,.10)" }} />

              <Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2} sx={{ mb: 2 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TuneRoundedIcon sx={{ color: GOLD }} />
                    <Typography sx={{ fontSize: 20, fontWeight: 1000 }}>4. Category details</Typography>
                  </Stack>
                  {attrLoading ? <CircularProgress size={18} /> : null}
                </Stack>

                <Typography sx={{ color: "rgba(255,255,255,.62)", fontWeight: 600, mb: 2 }}>
                  These details become buyer filters, like AWD, Automatic, Bedrooms, Size, Brand, or Condition.
                </Typography>

                {!finalCategorySlug ? (
                  <Alert severity="info" sx={{ borderRadius: 3 }}>Choose a category first to see its details.</Alert>
                ) : attrs.length === 0 && !attrLoading ? (
                  <Alert severity="info" sx={{ borderRadius: 3 }}>No extra details have been created for this category yet.</Alert>
                ) : (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
                      gap: 2,
                    }}
                  >
                    {attrs.map((attr) => {
                      const choices = parseChoices(attr.choices);
                      const value = attrValues[attr.key] || "";
                      const type = normalizeDataType(attr.dataType);

                      if (choices.length > 0 || type.includes("choice")) {
                        return (
                          <Box key={attr.key}>
                            <Typography sx={{ mb: 1, fontWeight: 950 }}>
                              {attr.label}{attr.isRequired ? " *" : ""}
                            </Typography>
                            <Stack direction="row" flexWrap="wrap" gap={1}>
                              {choices.map((choice) => {
                                const active = value === choice;
                                return (
                                  <Chip
                                    key={choice}
                                    label={choice}
                                    clickable
                                    onClick={() => setAttr(attr.key, choice)}
                                    sx={{
                                      borderRadius: 999,
                                      fontWeight: 900,
                                      color: active ? "#111" : "#fff",
                                      bgcolor: active ? GOLD : "rgba(255,255,255,.06)",
                                      border: active ? "1px solid rgba(245,222,179,.7)" : "1px solid rgba(255,255,255,.12)",
                                      "&:hover": { bgcolor: active ? GOLD : "rgba(245,222,179,.14)" },
                                    }}
                                  />
                                );
                              })}
                            </Stack>
                          </Box>
                        );
                      }

                      if (type.includes("bool")) {
                        return (
                          <FormControl key={attr.key} fullWidth>
                            <InputLabel>{attr.label}{attr.isRequired ? " *" : ""}</InputLabel>
                            <Select
                              label={`${attr.label}${attr.isRequired ? " *" : ""}`}
                              value={value}
                              onChange={(e) => setAttr(attr.key, e.target.value)}
                            >
                              <MenuItem value="true">Yes</MenuItem>
                              <MenuItem value="false">No</MenuItem>
                            </Select>
                          </FormControl>
                        );
                      }

                      return (
                        <TextField
                          key={attr.key}
                          label={`${attr.label}${attr.isRequired ? " *" : ""}`}
                          value={value}
                          onChange={(e) => setAttr(attr.key, e.target.value)}
                          type={type.includes("int") || type.includes("float") ? "number" : "text"}
                          fullWidth
                        />
                      );
                    })}
                  </Box>
                )}
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="flex-end" gap={1.5}>
                <Button
                  variant="outlined"
                  onClick={() => navigate("/dealer/listings")}
                  sx={{
                    borderRadius: 999,
                    color: "rgba(255,255,255,.82)",
                    borderColor: "rgba(255,255,255,.18)",
                    fontWeight: 900,
                    textTransform: "none",
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  disabled={saving}
                  onClick={onSubmit}
                  sx={{
                    borderRadius: 999,
                    px: 4,
                    fontWeight: 1000,
                    textTransform: "none",
                    bgcolor: GOLD,
                    color: "#111",
                    "&:hover": { bgcolor: "#ffe8b8" },
                  }}
                >
                  {saving ? "Creating..." : "Create listing & add photos"}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
