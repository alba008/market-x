// src/pages/dealer/DealerPostListingPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { gql, useMutation, useQuery } from "urql";
import { useNavigate } from "react-router-dom";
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
  FormControlLabel,
  InputLabel,
  LinearProgress,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";

import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import PhotoCameraRoundedIcon from "@mui/icons-material/PhotoCameraRounded";
import PublishRoundedIcon from "@mui/icons-material/PublishRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";

import SurfaceCard from "../../components/SurfaceCard";
import { trackEvent } from "../../analytics/ga";

/* =========================================================
   GraphQL
   ========================================================= */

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
      isFilterable
      isRequired
      choices
      sortOrder
    }
  }
`;

const MARKET_META_QUERY = gql`
  query MarketMeta {
    marketMeta {
      currencies {
        value
        label
      }
    }
  }
`;

const CREATE_LISTING_MUTATION = gql`
  mutation CreateListing($input: CreateListingInput!) {
    createListing(input: $input) {
      id
      title
      slug
      status
      category {
        id
        name
        slug
        parent {
          id
          name
          slug
        }
      }
    }
  }
`;

const UPDATE_LISTING_MUTATION = gql`
  mutation UpdateListing($listingId: ID!, $input: UpdateListingInput!) {
    updateListing(listingId: $listingId, input: $input) {
      id
      title
      status
    }
  }
`;

const PUBLISH_LISTING_MUTATION = gql`
  mutation PublishListing($listingId: ID!) {
    publishListing(listingId: $listingId) {
      id
      status
    }
  }
`;

/* =========================================================
   Types
   ========================================================= */

type Category = {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  subcategories?: Category[];
  parent?: Category | null;
};

type Attribute = {
  id: string;
  key: string;
  label: string;
  dataType: string;
  isFilterable: boolean;
  isRequired: boolean;
  choices?: any;
  sortOrder: number;
};

type UploadedImage = {
  id: number | string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  isCover?: boolean;
  sortOrder?: number;
};

type Option = { value: string; label: string };

/* =========================================================
   Helpers
   ========================================================= */

function safe(v?: string | null) {
  return (v ?? "").trim();
}

function toNumber(v: string) {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function normalizeChoices(choices: any): Array<{ label: string; value: string }> {
  if (!choices) return [];

  if (Array.isArray(choices) && choices.every((x) => typeof x === "string")) {
    return choices.map((x) => ({ label: x, value: x }));
  }

  if (Array.isArray(choices) && choices.every((x) => typeof x === "object" && x)) {
    return choices
      .map((x) => ({
        label: String(x.label ?? x.name ?? x.value ?? ""),
        value: String(x.value ?? x.key ?? x.label ?? x.name ?? ""),
      }))
      .filter((x) => x.label && x.value);
  }

  if (typeof choices === "object") {
    return Object.entries(choices).map(([k, v]) => ({ value: String(k), label: String(v ?? k) }));
  }

  return [];
}

function formatCategoryTitle(cat?: Category | null, sub?: Category | null) {
  if (cat && sub) return `${cat.name} → ${sub.name}`;
  if (cat) return cat.name;
  return "Choose category";
}

function resolveImageUrl(raw?: string | null) {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const env = (import.meta as any).env || {};
  const base = String(env.VITE_MEDIA_BASE_URL || env.VITE_BACKEND_URL || env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return base ? `${base}${path}` : path;
}

async function uploadListingImageREST(listingId: string, file: File, isCover: boolean, sortOrder: number) {
  const base = (import.meta as any).env?.VITE_API_BASE_URL || "";
  if (!base) throw new Error("Missing VITE_API_BASE_URL in .env");

  const access = localStorage.getItem("accessToken");
  if (!access) throw new Error("Not authenticated. Missing accessToken.");

  const fd = new FormData();
  fd.append("image", file);
  fd.append("is_cover", isCover ? "true" : "false");
  fd.append("sort_order", String(sortOrder));

  const res = await fetch(`${base.replace(/\/+$/, "")}/api/listings/${listingId}/images/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}` },
    body: fd,
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}). ${txt}`.trim());
  }

  return (await res.json()) as UploadedImage;
}

function StepBadge({ active, done, number }: { active: boolean; done: boolean; number: number }) {
  return (
    <Box
      sx={{
        width: 30,
        height: 30,
        borderRadius: 999,
        display: "grid",
        placeItems: "center",
        fontWeight: 1000,
        bgcolor: done ? "rgba(118,255,174,.18)" : active ? "rgba(245,222,179,.18)" : "rgba(255,255,255,.08)",
        color: done ? "#76ffae" : active ? "#f5deb3" : "rgba(255,255,255,.65)",
        border: done ? "1px solid rgba(118,255,174,.4)" : active ? "1px solid rgba(245,222,179,.38)" : "1px solid rgba(255,255,255,.12)",
      }}
    >
      {done ? <CheckCircleRoundedIcon fontSize="small" /> : number}
    </Box>
  );
}

/* =========================================================
   Page
   ========================================================= */

export default function DealerPostListingPage() {
  const nav = useNavigate();
  const photosRef = useRef<HTMLDivElement | null>(null);

  const [{ data: catData, fetching: catLoading, error: catError }] = useQuery({
    query: CATEGORIES_QUERY,
    requestPolicy: "cache-and-network",
  });

  const [{ data: metaData }] = useQuery({
    query: MARKET_META_QUERY,
    requestPolicy: "cache-and-network",
  });

  const categories: Category[] = useMemo(() => {
    const rows = catData?.categories ?? [];
    return [...rows].sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0) || String(a?.name).localeCompare(String(b?.name)));
  }, [catData]);

  const currencies: Option[] = metaData?.marketMeta?.currencies ?? [
    { value: "USD", label: "USD ($)" },
    { value: "TZS", label: "TSh" },
  ];

  const [activeStep, setActiveStep] = useState(0);
  const [parentSlug, setParentSlug] = useState("");
  const [categorySlug, setCategorySlug] = useState("");

  const selectedParent = useMemo(() => categories.find((c) => c.slug === parentSlug) || null, [categories, parentSlug]);
  const subcategories = useMemo(() => selectedParent?.subcategories ?? [], [selectedParent]);
  const selectedSubcategory = useMemo(() => subcategories.find((c) => c.slug === categorySlug) || null, [subcategories, categorySlug]);
  const finalCategorySlug = categorySlug || parentSlug;

  const [{ data: attrData, fetching: attrLoading, error: attrError }] = useQuery({
    query: CATEGORY_ATTRIBUTES_QUERY,
    variables: { categorySlug: finalCategorySlug },
    pause: !finalCategorySlug,
    requestPolicy: "cache-and-network",
  });

  const attributes: Attribute[] = useMemo(() => {
    const rows = attrData?.categoryAttributes ?? [];
    return [...rows].sort((a, b) => (a?.sortOrder ?? 0) - (b?.sortOrder ?? 0) || String(a?.label).localeCompare(String(b?.label)));
  }, [attrData]);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [country, setCountry] = useState("Tanzania");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [attrValues, setAttrValues] = useState<Record<string, string>>({});
  const [listingId, setListingId] = useState("");
  const [status, setStatus] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [localPreviews, setLocalPreviews] = useState<Array<{ url: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [okMsg, setOkMsg] = useState("");
  const [warnMsg, setWarnMsg] = useState("");

  const [{ fetching: creating, error: createErr }, createListing] = useMutation(CREATE_LISTING_MUTATION);
  const [{ fetching: updating, error: updateErr }, updateListing] = useMutation(UPDATE_LISTING_MUTATION);
  const [{ fetching: publishing, error: publishErr }, publishListing] = useMutation(PUBLISH_LISTING_MUTATION);

  useEffect(() => {
    setCategorySlug("");
    setAttrValues({});
  }, [parentSlug]);

  useEffect(() => {
    setAttrValues({});
  }, [categorySlug]);

  useEffect(() => {
    return () => localPreviews.forEach((p) => URL.revokeObjectURL(p.url));
  }, [localPreviews]);

  function setAttr(key: string, value: string) {
    setAttrValues((prev) => ({ ...prev, [key]: value }));
  }

  const requiredAttrKeys = useMemo(() => attributes.filter((a) => a.isRequired).map((a) => a.key), [attributes]);

  const missingBasics = useMemo(() => {
    const misses: string[] = [];
    if (!safe(finalCategorySlug)) misses.push("category");
    if (safe(title).length < 3) misses.push("title");
    if (!Number.isFinite(toNumber(price))) misses.push("price");
    if (!safe(currency)) misses.push("currency");
    if (!safe(city)) misses.push("city");
    if (!safe(region)) misses.push("region");
    if (!safe(country)) misses.push("country");
    if (!safe(description)) misses.push("description");
    for (const k of requiredAttrKeys) if (!safe(attrValues[k])) misses.push(`spec:${k}`);
    return misses;
  }, [finalCategorySlug, title, price, currency, city, region, country, description, requiredAttrKeys, attrValues]);

  const categoryReady = Boolean(parentSlug && (subcategories.length === 0 || categorySlug));
  const basicsReady = safe(title).length >= 3 && Number.isFinite(toNumber(price)) && safe(currency) && safe(city) && safe(region) && safe(country) && safe(description);
  const detailsReady = requiredAttrKeys.every((k) => safe(attrValues[k]));
  const canCreate = categoryReady && basicsReady && detailsReady && !creating && !updating;

  const progress = useMemo(() => {
    let n = 0;
    if (categoryReady) n += 25;
    if (safe(title).length >= 3) n += 15;
    if (Number.isFinite(toNumber(price))) n += 15;
    if (safe(city) && safe(region) && safe(country)) n += 15;
    if (safe(description)) n += 15;
    if (detailsReady) n += 15;
    return Math.min(n, 100);
  }, [categoryReady, title, price, city, region, country, description, detailsReady]);

  function buildAttributesInput() {
    return Object.entries(attrValues)
      .filter(([, value]) => safe(value))
      .map(([key, value]) => ({ key, value }));
  }

  async function handleSaveDraft() {
    setOkMsg("");
    setWarnMsg("");

    if (!canCreate) {
      setWarnMsg("Please complete category, required details, price, location, and description first.");
      return;
    }

    const input = {
      categorySlug: finalCategorySlug,
      title: safe(title),
      price: toNumber(price),
      currency,
      city: safe(city),
      region: safe(region),
      country: safe(country),
      description: safe(description),
      attributes: buildAttributesInput(),
    };

    const result = listingId
      ? await updateListing({ listingId, input: { ...input, attributes: input.attributes } })
      : await createListing({ input });

    if (result.error) {
      setWarnMsg(result.error.message);
      return;
    }

    const saved = result.data?.createListing || result.data?.updateListing;
    if (saved?.id) setListingId(String(saved.id));
    if (saved?.status) setStatus(String(saved.status));

    setOkMsg(listingId ? "Listing updated successfully." : "Draft created successfully. You can now add photos.");
    setActiveStep(3);
    photosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

    trackEvent("dealer_listing_saved", {
      category: parentSlug,
      subcategory: categorySlug || finalCategorySlug,
    });
  }

  async function handleFiles(files: FileList | null) {
    setWarnMsg("");
    setOkMsg("");

    if (!files?.length) return;

    let id = listingId;
    if (!id) {
      await handleSaveDraft();
      // handleSaveDraft updates state async; use warning to let user click upload again if id not available yet.
      id = listingId;
    }

    if (!id) {
      setWarnMsg("Save the listing first, then upload photos.");
      return;
    }

    const selected = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!selected.length) {
      setWarnMsg("Please choose image files only.");
      return;
    }

    setUploading(true);
    try {
      const previews = selected.map((f) => ({ url: URL.createObjectURL(f), name: f.name }));
      setLocalPreviews((prev) => [...prev, ...previews]);

      const uploaded: UploadedImage[] = [];
      for (let i = 0; i < selected.length; i++) {
        uploaded.push(await uploadListingImageREST(id, selected[i], images.length + uploaded.length === 0, images.length + uploaded.length));
      }
      setImages((prev) => [...prev, ...uploaded]);
      setOkMsg(`Uploaded ${uploaded.length} photo${uploaded.length === 1 ? "" : "s"}.`);
    } catch (e: any) {
      setWarnMsg(e?.message || "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handlePublish() {
    setOkMsg("");
    setWarnMsg("");

    if (!listingId) {
      setWarnMsg("Save the listing first before publishing.");
      return;
    }

    const result = await publishListing({ listingId });
    if (result.error) {
      setWarnMsg(result.error.message);
      return;
    }

    setStatus(result.data?.publishListing?.status || "PUBLISHED");
    setOkMsg("Listing published successfully.");
    trackEvent("dealer_listing_published", { listingId });
  }

  function resetForm() {
    setActiveStep(0);
    setParentSlug("");
    setCategorySlug("");
    setTitle("");
    setPrice("");
    setCurrency("USD");
    setDescription("");
    setCountry("Tanzania");
    setRegion("");
    setCity("");
    setAttrValues({});
    setListingId("");
    setStatus("");
    setImages([]);
    setLocalPreviews((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });
    setOkMsg("");
    setWarnMsg("");
  }

  function renderAttribute(attr: Attribute) {
    const value = attrValues[attr.key] ?? "";
    const choices = normalizeChoices(attr.choices);
    const label = `${attr.label}${attr.isRequired ? " *" : ""}`;
    const type = String(attr.dataType || "text").toLowerCase();

    if (type === "choice" && choices.length) {
      return (
        <Box key={attr.key}>
          <Typography sx={{ mb: 1, fontWeight: 950, color: "rgba(255,255,255,.88)" }}>{label}</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {choices.map((choice) => {
              const selected = value === choice.value;
              return (
                <Chip
                  key={choice.value}
                  label={choice.label}
                  clickable
                  onClick={() => setAttr(attr.key, selected ? "" : choice.value)}
                  sx={{
                    borderRadius: 999,
                    px: 0.6,
                    fontWeight: 900,
                    color: selected ? "#1b1307" : "rgba(255,255,255,.88)",
                    bgcolor: selected ? "#f5deb3" : "rgba(255,255,255,.06)",
                    border: selected ? "1px solid #f5deb3" : "1px solid rgba(255,255,255,.14)",
                    "&:hover": { bgcolor: selected ? "#f5deb3" : "rgba(245,222,179,.14)" },
                  }}
                />
              );
            })}
          </Stack>
        </Box>
      );
    }

    if (type === "bool") {
      return (
        <FormControl key={attr.key} fullWidth>
          <Typography sx={{ mb: 0.75, fontWeight: 950, color: "rgba(255,255,255,.88)" }}>{label}</Typography>
          <RadioGroup row value={value} onChange={(e) => setAttr(attr.key, e.target.value)}>
            <FormControlLabel value="true" control={<Radio />} label="Yes" />
            <FormControlLabel value="false" control={<Radio />} label="No" />
          </RadioGroup>
        </FormControl>
      );
    }

    const inputType = type === "int" || type === "float" ? "number" : "text";
    return (
      <TextField
        key={attr.key}
        fullWidth
        type={inputType}
        label={label}
        value={value}
        onChange={(e) => setAttr(attr.key, e.target.value)}
      />
    );
  }

  const photoUrls = useMemo(() => {
    const uploaded = images.map((img) => resolveImageUrl(img.thumbnailUrl || img.imageUrl || "")).filter(Boolean);
    return [...localPreviews.map((p) => p.url), ...uploaded];
  }, [images, localPreviews]);

  const busy = creating || updating || publishing || uploading;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#07080b", color: "#fff", py: { xs: 2, md: 4 } }}>
      <Container maxWidth="lg">
        <Stack spacing={3}>
          <Box
            sx={{
              p: { xs: 2.2, md: 3.4 },
              borderRadius: 5,
              background:
                "radial-gradient(circle at top left, rgba(245,222,179,.20), rgba(255,255,255,.035) 45%, rgba(0,0,0,.18))",
              border: "1px solid rgba(245,222,179,.18)",
              boxShadow: "0 24px 80px rgba(0,0,0,.38)",
            }}
          >
            <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "flex-start", md: "center" }} justifyContent="space-between">
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <AddCircleRoundedIcon sx={{ color: "#f5deb3" }} />
                  <Typography sx={{ fontSize: 13, letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(255,255,255,.62)", fontWeight: 950 }}>
                    Dealer dashboard
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: { xs: 30, md: 44 }, fontWeight: 1000, lineHeight: 1.04 }}>
                  Post a new listing
                </Typography>
                <Typography sx={{ mt: 1, maxWidth: 760, color: "rgba(255,255,255,.68)", fontWeight: 650 }}>
                  Choose the main category, select the exact subcategory, add details, upload photos, then publish. The form only shows the fields needed for that item.
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} flexWrap="wrap">
                {status ? <Chip label={status} color={status === "PUBLISHED" ? "success" : "default"} sx={{ fontWeight: 900 }} /> : null}
                {listingId ? <Chip label={`Draft #${listingId}`} sx={{ fontWeight: 900, color: "#f5deb3", border: "1px solid rgba(245,222,179,.28)" }} /> : null}
              </Stack>
            </Stack>

            <Box sx={{ mt: 3 }}>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{ height: 8, borderRadius: 999, bgcolor: "rgba(255,255,255,.08)", "& .MuiLinearProgress-bar": { bgcolor: "#f5deb3" } }}
              />
            </Box>
          </Box>

          {busy ? <LinearProgress sx={{ borderRadius: 999 }} /> : null}
          {catError ? <Alert severity="error">Categories failed to load: {catError.message}</Alert> : null}
          {attrError ? <Alert severity="warning">Category attributes failed to load: {attrError.message}</Alert> : null}
          {createErr ? <Alert severity="error">Create error: {createErr.message}</Alert> : null}
          {updateErr ? <Alert severity="error">Update error: {updateErr.message}</Alert> : null}
          {publishErr ? <Alert severity="error">Publish error: {publishErr.message}</Alert> : null}
          {warnMsg ? <Alert severity="warning">{warnMsg}</Alert> : null}
          {okMsg ? <Alert severity="success">{okMsg}</Alert> : null}

          <Card sx={{ borderRadius: 5, bgcolor: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.10)", color: "#fff" }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stepper activeStep={activeStep} alternativeLabel sx={{ display: { xs: "none", md: "flex" }, mb: 3 }}>
                {[
                  "Category",
                  "Basic Info",
                  "Details",
                  "Photos",
                  "Publish",
                ].map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "280px 1fr" }, gap: 3 }}>
                <Stack spacing={1.2} sx={{ position: { md: "sticky" }, top: 90, alignSelf: "start" }}>
                  {[
                    { n: 1, label: "Choose category", done: categoryReady },
                    { n: 2, label: "Basic information", done: basicsReady },
                    { n: 3, label: "Item details", done: detailsReady },
                    { n: 4, label: "Photos", done: images.length > 0 || localPreviews.length > 0 },
                    { n: 5, label: "Publish", done: status === "PUBLISHED" },
                  ].map((s, idx) => (
                    <Box
                      key={s.n}
                      onClick={() => setActiveStep(idx)}
                      sx={{
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 1.2,
                        p: 1.25,
                        borderRadius: 3,
                        bgcolor: activeStep === idx ? "rgba(245,222,179,.12)" : "rgba(255,255,255,.035)",
                        border: activeStep === idx ? "1px solid rgba(245,222,179,.28)" : "1px solid rgba(255,255,255,.08)",
                      }}
                    >
                      <StepBadge active={activeStep === idx} done={Boolean(s.done)} number={s.n} />
                      <Typography sx={{ fontWeight: 950, fontSize: 14 }}>{s.label}</Typography>
                    </Box>
                  ))}

                  <Button startIcon={<RestartAltRoundedIcon />} onClick={resetForm} sx={{ mt: 1, borderRadius: 999, color: "rgba(255,255,255,.75)" }}>
                    Reset form
                  </Button>
                </Stack>

                <Stack spacing={3}>
                  <SurfaceCard>
                    <Stack spacing={2.2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CategoryRoundedIcon sx={{ color: "#f5deb3" }} />
                        <Box>
                          <Typography sx={{ fontSize: 22, fontWeight: 1000 }}>1. Category</Typography>
                          <Typography sx={{ color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                            Select the main category first, then the exact subcategory.
                          </Typography>
                        </Box>
                      </Stack>

                      {catLoading ? (
                        <Stack direction="row" spacing={1} alignItems="center">
                          <CircularProgress size={18} />
                          <Typography>Loading categories...</Typography>
                        </Stack>
                      ) : (
                        <>
                          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(4, 1fr)" }, gap: 1.2 }}>
                            {categories.map((cat) => {
                              const selected = parentSlug === cat.slug;
                              return (
                                <Box
                                  key={cat.slug}
                                  onClick={() => {
                                    setParentSlug(cat.slug);
                                    setActiveStep(0);
                                  }}
                                  sx={{
                                    cursor: "pointer",
                                    p: 1.6,
                                    borderRadius: 4,
                                    minHeight: 92,
                                    display: "flex",
                                    flexDirection: "column",
                                    justifyContent: "space-between",
                                    bgcolor: selected ? "rgba(245,222,179,.16)" : "rgba(255,255,255,.045)",
                                    border: selected ? "1px solid rgba(245,222,179,.42)" : "1px solid rgba(255,255,255,.10)",
                                    boxShadow: selected ? "0 18px 44px rgba(245,222,179,.10)" : "none",
                                    transition: "all .18s ease",
                                    "&:hover": { transform: "translateY(-2px)", borderColor: "rgba(245,222,179,.30)" },
                                  }}
                                >
                                  <Typography sx={{ fontWeight: 1000 }}>{cat.name}</Typography>
                                  <Typography sx={{ color: "rgba(255,255,255,.55)", fontSize: 12 }}>
                                    {(cat.subcategories || []).length} subcategories
                                  </Typography>
                                </Box>
                              );
                            })}
                          </Box>

                          {selectedParent ? (
                            <Box sx={{ mt: 1.5, p: 2, borderRadius: 4, bgcolor: "rgba(0,0,0,.18)", border: "1px solid rgba(255,255,255,.08)" }}>
                              <Typography sx={{ mb: 1.2, fontWeight: 1000 }}>
                                Choose a subcategory for {selectedParent.name}
                              </Typography>

                              {subcategories.length ? (
                                <Stack direction="row" flexWrap="wrap" gap={1}>
                                  {subcategories.map((sub) => {
                                    const selected = categorySlug === sub.slug;
                                    return (
                                      <Chip
                                        key={sub.slug}
                                        label={sub.name}
                                        clickable
                                        onClick={() => {
                                          setCategorySlug(sub.slug);
                                          setActiveStep(1);
                                        }}
                                        sx={{
                                          borderRadius: 999,
                                          px: 0.8,
                                          fontWeight: 950,
                                          color: selected ? "#1b1307" : "rgba(255,255,255,.88)",
                                          bgcolor: selected ? "#f5deb3" : "rgba(255,255,255,.06)",
                                          border: selected ? "1px solid #f5deb3" : "1px solid rgba(255,255,255,.14)",
                                        }}
                                      />
                                    );
                                  })}
                                </Stack>
                              ) : (
                                <Alert severity="info">No subcategories yet. This listing will use {selectedParent.name} directly.</Alert>
                              )}
                            </Box>
                          ) : null}

                          <Alert severity={categoryReady ? "success" : "info"}>
                            Selected: <b>{formatCategoryTitle(selectedParent, selectedSubcategory)}</b>
                          </Alert>
                        </>
                      )}
                    </Stack>
                  </SurfaceCard>

                  <SurfaceCard>
                    <Stack spacing={2.2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <DescriptionRoundedIcon sx={{ color: "#f5deb3" }} />
                        <Box>
                          <Typography sx={{ fontSize: 22, fontWeight: 1000 }}>2. Basic information</Typography>
                          <Typography sx={{ color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                            Keep it simple and clear. Buyers should understand the item quickly.
                          </Typography>
                        </Box>
                      </Stack>

                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 1fr" }, gap: 2 }}>
                        <TextField label="Listing title *" value={title} onChange={(e) => setTitle(e.target.value)} fullWidth placeholder="Example: Toyota IST 2005" />
                        <TextField label="Price *" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} fullWidth />
                        <FormControl fullWidth>
                          <InputLabel>Currency *</InputLabel>
                          <Select label="Currency *" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                            {currencies.map((c) => (
                              <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" }, gap: 2 }}>
                        <TextField label="Country *" value={country} onChange={(e) => setCountry(e.target.value)} fullWidth />
                        <TextField label="Region *" value={region} onChange={(e) => setRegion(e.target.value)} fullWidth placeholder="Dar es Salaam" />
                        <TextField label="City *" value={city} onChange={(e) => setCity(e.target.value)} fullWidth placeholder="Kinondoni" />
                      </Box>

                      <TextField
                        label="Description *"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        fullWidth
                        multiline
                        minRows={5}
                        placeholder="Describe condition, location, features, and why the item is worth buying."
                      />

                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                        <Button
                          variant="contained"
                          disabled={!categoryReady || !basicsReady}
                          onClick={() => setActiveStep(2)}
                          endIcon={<KeyboardArrowRightRoundedIcon />}
                          sx={{ borderRadius: 999, fontWeight: 1000, bgcolor: "#f5deb3", color: "#1b1307", "&:hover": { bgcolor: "#e8cf9f" } }}
                        >
                          Continue to details
                        </Button>
                      </Stack>
                    </Stack>
                  </SurfaceCard>

                  <SurfaceCard>
                    <Stack spacing={2.2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <TuneRoundedIcon sx={{ color: "#f5deb3" }} />
                        <Box>
                          <Typography sx={{ fontSize: 22, fontWeight: 1000 }}>3. Item details</Typography>
                          <Typography sx={{ color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                            These fields come from the selected subcategory in the backend.
                          </Typography>
                        </Box>
                      </Stack>

                      {!finalCategorySlug ? (
                        <Alert severity="info">Choose a category first.</Alert>
                      ) : attrLoading ? (
                        <Stack direction="row" spacing={1} alignItems="center"><CircularProgress size={18} /><Typography>Loading details...</Typography></Stack>
                      ) : attributes.length ? (
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2.2 }}>
                          {attributes.map(renderAttribute)}
                        </Box>
                      ) : (
                        <Alert severity="info">No extra details are required for this category yet.</Alert>
                      )}

                      <Divider sx={{ borderColor: "rgba(255,255,255,.10)" }} />

                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                        <Button
                          variant="contained"
                          onClick={handleSaveDraft}
                          disabled={!canCreate}
                          startIcon={<AddCircleRoundedIcon />}
                          sx={{ borderRadius: 999, fontWeight: 1000, bgcolor: "#f5deb3", color: "#1b1307", "&:hover": { bgcolor: "#e8cf9f" } }}
                        >
                          {listingId ? "Update draft" : "Save draft"}
                        </Button>

                        {missingBasics.length ? (
                          <Typography sx={{ alignSelf: "center", color: "rgba(255,255,255,.55)", fontSize: 13 }}>
                            Missing: {missingBasics.slice(0, 5).join(", ")}{missingBasics.length > 5 ? "..." : ""}
                          </Typography>
                        ) : null}
                      </Stack>
                    </Stack>
                  </SurfaceCard>

                  <SurfaceCard ref={photosRef as any}>
                    <Stack spacing={2.2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <PhotoCameraRoundedIcon sx={{ color: "#f5deb3" }} />
                        <Box>
                          <Typography sx={{ fontSize: 22, fontWeight: 1000 }}>4. Photos</Typography>
                          <Typography sx={{ color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                            Add clear photos. First photo becomes the cover image.
                          </Typography>
                        </Box>
                      </Stack>

                      <Box
                        component="label"
                        sx={{
                          cursor: listingId ? "pointer" : "not-allowed",
                          p: { xs: 2.5, md: 4 },
                          borderRadius: 5,
                          textAlign: "center",
                          bgcolor: "rgba(255,255,255,.035)",
                          border: "1px dashed rgba(245,222,179,.38)",
                          opacity: listingId ? 1 : 0.55,
                        }}
                      >
                        <CloudUploadRoundedIcon sx={{ fontSize: 42, color: "#f5deb3" }} />
                        <Typography sx={{ mt: 1, fontWeight: 1000 }}>Click to upload photos</Typography>
                        <Typography sx={{ mt: 0.5, color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                          Save the draft first, then upload JPG/PNG/WebP images.
                        </Typography>
                        <input hidden type="file" accept="image/*" multiple disabled={!listingId || uploading} onChange={(e) => handleFiles(e.target.files)} />
                      </Box>

                      {photoUrls.length ? (
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(5, 1fr)" }, gap: 1.2 }}>
                          {photoUrls.map((url, idx) => (
                            <Box key={`${url}-${idx}`} sx={{ position: "relative", borderRadius: 3, overflow: "hidden", aspectRatio: "1 / 1", bgcolor: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.10)" }}>
                              <Box component="img" src={url} alt="Listing" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                              {idx === 0 ? <Chip size="small" label="Cover" sx={{ position: "absolute", top: 8, left: 8, fontWeight: 950, bgcolor: "#f5deb3", color: "#1b1307" }} /> : null}
                            </Box>
                          ))}
                        </Box>
                      ) : null}
                    </Stack>
                  </SurfaceCard>

                  <SurfaceCard>
                    <Stack spacing={2.2}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <PublishRoundedIcon sx={{ color: "#f5deb3" }} />
                        <Box>
                          <Typography sx={{ fontSize: 22, fontWeight: 1000 }}>5. Publish</Typography>
                          <Typography sx={{ color: "rgba(255,255,255,.58)", fontSize: 13 }}>
                            Review your listing, then publish it when ready.
                          </Typography>
                        </Box>
                      </Stack>

                      <Box sx={{ p: 2, borderRadius: 4, bgcolor: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.10)" }}>
                        <Typography sx={{ fontWeight: 1000, fontSize: 18 }}>{title || "Untitled listing"}</Typography>
                        <Typography sx={{ mt: 0.5, color: "#f5deb3", fontWeight: 1000 }}>{price ? `${currency} ${price}` : "No price yet"}</Typography>
                        <Typography sx={{ mt: 0.5, color: "rgba(255,255,255,.65)" }}>{formatCategoryTitle(selectedParent, selectedSubcategory)}</Typography>
                        <Typography sx={{ mt: 0.5, color: "rgba(255,255,255,.55)", fontSize: 13 }}>{city && region ? `${city}, ${region}, ${country}` : "Location incomplete"}</Typography>
                      </Box>

                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
                        <Button
                          variant="contained"
                          disabled={!listingId || publishing}
                          onClick={handlePublish}
                          startIcon={<PublishRoundedIcon />}
                          sx={{ borderRadius: 999, fontWeight: 1000, bgcolor: "#f5deb3", color: "#1b1307", "&:hover": { bgcolor: "#e8cf9f" } }}
                        >
                          Publish listing
                        </Button>

                        <Button
                          variant="outlined"
                          disabled={!listingId}
                          onClick={() => nav(`/dealer/listings`)}
                          sx={{ borderRadius: 999, fontWeight: 1000, color: "#f5deb3", borderColor: "rgba(245,222,179,.38)" }}
                        >
                          Go to my listings
                        </Button>
                      </Stack>
                    </Stack>
                  </SurfaceCard>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
