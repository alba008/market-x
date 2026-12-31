import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import RoomRoundedIcon from "@mui/icons-material/RoomRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import { shouldUploadPhoto } from "./photoRetryDecision";
import { useMutation, useQuery } from "urql";
import MarketCategoryTiles from "../../components/MarketCategoryTiles";
import {
  Box, Button, Chip, Container, Paper, Stack, Typography,
  TextField, MenuItem
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

const SELL_STUDIO_CATEGORIES = `
  query SellStudioCategories {
    categories {
      id
      name
      slug
      representativeImageUrl
    }
  }
`;

const SELL_STUDIO_ATTRIBUTES = `
  query SellStudioAttributes($categorySlug: String!) {
    categoryAttributes(categorySlug: $categorySlug) {
      key
      label
      dataType
      isRequired
      choices
      sortOrder
    }
  }
`;

type StudioAttribute = {
  key: string;
  label: string;
  dataType: string;
  isRequired: boolean;
  choices?: unknown;
  sortOrder?: number;
};

function attributeChoices(raw: unknown): Array<{ value: string; label: string }> {
  let values = raw;

  if (typeof values === "string") {
    try {
      values = JSON.parse(values);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(values)) return [];

  return values.map((item) => {
    if (typeof item === "string" || typeof item === "number") {
      return { value: String(item), label: String(item) };
    }

    if (item && typeof item === "object") {
      const row = item as Record<string, unknown>;
      const value = String(row.value ?? row.key ?? row.label ?? "");
      return { value, label: String(row.label ?? value) };
    }

    return { value: "", label: "" };
  }).filter((item) => item.value);
}

const stages = ["Category", "Details", "Photos", "Review & Publish"];

export default function DealerSellStudioPage() {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const [previewIndex, setPreviewIndex] = useState(0);

  // SELL_STUDIO_DRAFT_SAVE_V1
  const [listingId, setListingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // MAKUTANONI_SELLER_SUBMISSION_STATE_V1
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [, createListing] = useMutation(`
    mutation SellStudioCreateListing($input: CreateListingInput!) {
      createListing(input: $input) { id status }
    }
  `);

  const [, updateListing] = useMutation(`
    mutation SellStudioUpdateListing(
      $listingId: ID!
      $input: UpdateListingInput!
    ) {
      updateListing(listingId: $listingId, input: $input) {
        id
        status
      }
    }
  `);

  // MAKUTANONI_SELLER_SUBMIT_MUTATION_V1
  const [, submitListing] = useMutation(`
    mutation SellStudioSubmitListing($listingId: ID!) {
      submitListing(listingId: $listingId) {
        id
        status
      }
    }
  `);

  // MAKUTANONI_SELLER_SUBMISSION_HANDLER_V1
  async function handleSubmitListing() {
    if (submitting || submitted) return;

    if (!listingId) {
      setSaveError("Please save your listing before submitting.");
      return;
    }

    if (
      uploadingPhotos ||
      selectedPhotos.length === 0 ||
      uploadedPhotoCount !== selectedPhotos.length
    ) {
      setSaveError("Please finish uploading your photos before submitting.");
      return;
    }

    setSubmitting(true);
    setSaveError("");

    try {
      const result = await submitListing({ listingId });

      if (result.error) {
        setSaveError(friendlyGraphQLErrorMessage(result.error.message));
        return;
      }

      if (!result.data?.submitListing?.id) {
        setSaveError("Submission could not be confirmed. Please try again.");
        return;
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      setSaveError(
        "Unable to confirm submission. Please check your listing before retrying."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStudioContinue() {
    if (saving) return;

    if (step === 2) {
      await uploadStudioPhotos();
      return;
    }

    if (step !== 1) {
      setStep((current) => Math.min(3, current + 1));
      return;
    }

    if (
      !selectedCategory ||
      title.trim().length < 3 ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      !currency.trim() ||
      !country.trim() ||
      !region.trim() ||
      !city.trim() ||
      !description.trim() ||
      !attributesReady
    ) {
      setSaveError("Please complete all required listing details.");
      return;
    }

    setSaving(true);
    setSaveError("");

    const input = {
      categorySlug: selectedCategory,
      title: title.trim(),
      price: Number(price),
      currency,
      country: country.trim(),
      region: region.trim(),
      city: city.trim(),
      description: description.trim(),
      attributes: Object.entries(attributeValues)
        .filter(([, value]) => value.trim())
        .map(([key, value]) => ({ key, value })),
    };

    try {
      const result = listingId
        ? await updateListing({ listingId, input })
        : await createListing({ input });

      if (result.error) throw result.error;

      const saved =
        result.data?.createListing ?? result.data?.updateListing;

      if (!saved?.id) {
        throw new Error("Django did not return a listing ID.");
      }

      setListingId(String(saved.id));
      setStep(2);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? friendlyGraphQLErrorMessage(error.message)
          : "Unable to save listing draft."
      );
    } finally {
      setSaving(false);
    }
  }

  // SELL_STUDIO_IMAGE_RECONCILE_V1
  async function getServerPhotoUploadIds(
    base: string,
    access: string,
    currentListingId: string
  ): Promise<Set<string>> {
    const response = await fetch(
      `${base}/api/listings/${encodeURIComponent(currentListingId)}/images/`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${access}` },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        "Unable to verify uploaded photos. Please check your connection and retry."
      );
    }

    const payload: unknown = await response.json();

    // SELL_STUDIO_IMAGE_RESPONSE_FIX_V1
    // The API returns an object containing an images array.
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("images" in payload) ||
      !Array.isArray(payload.images)
    ) {
      throw new Error(
        "We couldn't verify your uploaded photos. Please try again."
      );
    }

    const ids = new Set<string>();

    for (const item of payload.images) {
      if (
        typeof item === "object" &&
        item !== null &&
        "uploadId" in item &&
        typeof item.uploadId === "string"
      ) {
        ids.add(item.uploadId.toLowerCase());
      }
    }

    return ids;
  }

  // SELL_STUDIO_PHOTO_UPLOAD_V1
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadedPhotoCount, setUploadedPhotoCount] = useState(0);

  async function uploadStudioPhotos() {
    if (uploadingPhotos || saving) return;

    if (!listingId) {
      setSaveError("Please save your listing details before uploading photos.");
      return;
    }

    if (!selectedPhotos.length) {
      setSaveError("Please add at least one product photo.");
      return;
    }

    const base = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
    const access = localStorage.getItem("accessToken");

    if (!base || !access) {
      setSaveError("Please sign in again before uploading your photos.");
      return;
    }

    setUploadingPhotos(true);
    setSaveError("");

    try {
      // SELL_STUDIO_SAFE_RETRY_V1
      // Check Django before retrying any photo.
      const serverIds = await getServerPhotoUploadIds(
        base,
        access,
        listingId
      );

      for (let index = 0; index < selectedPhotos.length; index++) {
        const photo = selectedPhotos[index];
        const uploadId = getPhotoUploadId(photo);

        // SELL_STUDIO_RETRY_DECISION_V1
        if (!shouldUploadPhoto(uploadId, serverIds)) {
          setUploadedPhotoCount(index + 1);
          continue;
        }

        const form = new FormData();
        form.append("image", photo);
        form.append("is_cover", index === 0 ? "true" : "false");
        form.append("sort_order", String(index));
        // SELL_STUDIO_SEND_UPLOAD_UUID_V1
        form.append("upload_id", uploadId);

        const response = await fetch(
          `${base}/api/listings/${encodeURIComponent(listingId)}/images/`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${access}` },
            body: form,
          }
        );

        if (!response.ok) {
          throw new Error(`Photo ${index + 1} could not be uploaded.`);
        }

        setUploadedPhotoCount(index + 1);
      }

      setStep(3);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? friendlyGraphQLErrorMessage(error.message)
          : "We couldn't upload your photos. Please try again."
      );
    } finally {
      setUploadingPhotos(false);
    }
  }

  // SELL_STUDIO_PHOTOS_UI_V1
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);

  // SELL_STUDIO_PHOTO_UUID_V1
  // Keep the same UUID for each File across upload retries.
  const photoUploadIds = useRef(new WeakMap<File, string>());

  function getPhotoUploadId(file: File): string {
    let id = photoUploadIds.current.get(file);

    if (!id) {
      id = crypto.randomUUID();
      photoUploadIds.current.set(file, id);
    }

    return id;
  }

  // SELL_STUDIO_DRAG_SORT_V1
  const [draggedPhotoIndex, setDraggedPhotoIndex] =
    useState<number | null>(null);

  function movePhoto(from: number, to: number) {
    // SELL_STUDIO_PHOTO_EDIT_LOCK_V1
    if (uploadingPhotos || uploadedPhotoCount > 0) return;
    if (from === to) return;

    setSelectedPhotos((current) => {
      if (
        from < 0 || to < 0 ||
        from >= current.length || to >= current.length
      ) return current;

      const reordered = [...current];
      const [photo] = reordered.splice(from, 1);
      reordered.splice(to, 0, photo);
      return reordered;
    });
  }
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = selectedPhotos.map((file) => URL.createObjectURL(file));
    setPhotoPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedPhotos]);

  // SELL_STUDIO_PHOTO_LIMIT_V1
  const MAX_STUDIO_PHOTOS = 5;
  const MAX_STUDIO_PHOTO_BYTES = 2 * 1024 * 1024;

  function handleSelectPhotos(files: FileList | null) {
    if (!files?.length || uploadingPhotos || uploadedPhotoCount > 0) return;

    const incoming = Array.from(files);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    const invalid = incoming.find(
      (file) =>
        !allowedTypes.includes(file.type) ||
        file.size > MAX_STUDIO_PHOTO_BYTES
    );

    if (invalid) {
      setSaveError(
        "Please select JPEG, PNG or WebP images, maximum 2 MB each."
      );
      return;
    }

    if (selectedPhotos.length + incoming.length > MAX_STUDIO_PHOTOS) {
      setSaveError(
        `Maximum ${MAX_STUDIO_PHOTOS} photos allowed: 1 cover and 4 gallery photos.`
      );
      return;
    }

    setSaveError("");
    setSelectedPhotos((current) => [...current, ...incoming]);
  }

  function removeSelectedPhoto(index: number) {
    if (uploadingPhotos || uploadedPhotoCount > 0) return;
    setSelectedPhotos((current) =>
      current.filter((_, position) => position !== index)
    );
  }
  const [selectedCategory, setSelectedCategory] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [country, setCountry] = useState("Tanzania");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");

  const [attributeValues, setAttributeValues] =
    useState<Record<string, string>>({});

  const [{
    data: attributeData,
    fetching: attributesLoading,
    error: attributesError,
  }] = useQuery({
    query: SELL_STUDIO_ATTRIBUTES,
    variables: { categorySlug: selectedCategory },
    pause: !selectedCategory,
    requestPolicy: "cache-and-network",
  });

  const attributes: StudioAttribute[] = (
    (attributeData?.categoryAttributes ?? []) as StudioAttribute[]
  ).slice().sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );

  const requiredAttributesComplete = attributes.every(
    (attribute) =>
      !attribute.isRequired ||
      Boolean(attributeValues[attribute.key]?.trim())
  );

  const attributesReady =
    !attributesLoading &&
    !attributesError &&
    requiredAttributesComplete;



  const [{ data, fetching, error }] = useQuery({
    query: SELL_STUDIO_CATEGORIES,
    requestPolicy: "cache-and-network",
  });

  const categories = data?.categories ?? [];

  const categoryImages = categories
    .filter((c: any) => c.representativeImageUrl)
    .map((c: any) => ({
      categorySlug: c.slug,
      imageUrl: c.representativeImageUrl,
    }));


  // MAKUTANONI_STUDIO_PREVIEW_V2
  function startAnotherListing() {
    setListingId(null);
    setSubmitted(false);
    setSubmitting(false);
    setSaving(false);
    setSaveError("");
    setUploadingPhotos(false);
    setUploadedPhotoCount(0);
    setSelectedPhotos([]);
    setDraggedPhotoIndex(null);
    photoUploadIds.current = new WeakMap<File, string>();
    setPreviewIndex(0);
    setSelectedCategory("");
    setTitle("");
    setPrice("");
    setCurrency("TZS");
    setCountry("Tanzania");
    setRegion("");
    setCity("");
    setDescription("");
    setAttributeValues({});
    setStep(0);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  useEffect(() => {
    setPreviewIndex(0);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  if (submitted) {
    return (
      <Box sx={{ bgcolor: "#F7F7F7", minHeight: "80vh", py: { xs: 4, md: 8 } }}>
        <Container maxWidth="sm">
          <Paper elevation={0} sx={{
            border: "1px solid #E4E4E4",
            borderRadius: "0.1px",
            p: { xs: 3, md: 5 },
            textAlign: "center"
          }}>
            <Stack spacing={2.5} alignItems="center">
              <CheckCircleOutlineRoundedIcon sx={{
                fontSize: 72, color: "#388E3C"
              }} />

              <Typography sx={{ fontSize: 28, fontWeight: 700 }}>
                Listing submitted successfully
              </Typography>

              <Chip label="Pending review" sx={{
                bgcolor: "#F5F0E5", color: "#876522"
              }} />

              <Typography sx={{ fontWeight: 600 }}>
                {title}
              </Typography>

              <Typography color="text.secondary">
                Your listing is awaiting management approval.
                It will become publicly visible once approved.
                You can track its status from your account.
              </Typography>

              <Button fullWidth variant="contained" disableElevation
                onClick={() => navigate("/dealer/listings")}
                sx={{ bgcolor: "#171717", color: "#fff", py: 1.5, borderRadius: "0.1px" }}>
                View my listings
              </Button>

              <Button fullWidth variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={startAnotherListing}
                sx={{ color: "#171717", borderColor: "#CCC", py: 1.5, borderRadius: "0.1px" }}>
                Create another listing
              </Button>

              <Button onClick={() => navigate("/")}
                sx={{ color: "#666" }}>
                Return to homepage
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#faf8f4", py: { xs: 3, md: 6 } }}>
      <Container maxWidth="lg">
        <Stack spacing={3}>
          <Box>
            <Typography sx={{
              fontSize: 12, letterSpacing: 2,
              fontWeight: 900, color: "#a47c32"
            }}>
              MAKUTANONI / SELL STUDIO
            </Typography>

            <Typography sx={{
              mt: 1, fontSize: { xs: 32, md: 46 },
              fontWeight: 900, color: "#222", letterSpacing: "-.04em"
            }}>
              Create your listing
            </Typography>

            <Typography sx={{ mt: 1, color: "#706c65" }}>
              Bring your products to market in four simple steps.
            </Typography>
          </Box>

          <Paper elevation={0} sx={{
            p: { xs: 2, md: 4 },
            borderRadius: 4,
            bgcolor: "#fff",
            border: "1px solid #e9e3d9"
          }}>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 4 }}>
              {stages.map((stage, index) => (
                <Chip
                  key={stage}
                  onClick={() => {
                    // MAKUTANONI_REVIEW_NAVIGATION_GUARD_V1
                    if (saving || uploadingPhotos || submitting) return;
                    if (index <= 1) {
                      setStep(index);
                    } else if (index === 2 && listingId && step >= 2) {
                      setStep(index);
                    } else if (
                      index === 3 &&
                      step >= 2 &&
                      listingId &&
                      !uploadingPhotos &&
                      selectedPhotos.length > 0 &&
                      uploadedPhotoCount === selectedPhotos.length
                    ) {
                      setStep(index);
                    }
                  }}
                  label={`${index + 1}. ${stage}`}
                  sx={{
                    fontWeight: 800,
                    bgcolor: step === index ? "#f3e2bc" : "#f6f5f2",
                    color: "#262626",
                    border: step === index
                      ? "1px solid #c7a05b"
                      : "1px solid transparent"
                  }}
                />
              ))}
            </Stack>

            <Typography sx={{
              fontSize: { xs: 23, md: 30 },
              fontWeight: 900, color: "#252525"
            }}>
              {[
                "What are you selling?",
                "Tell buyers about your item",
                "Show buyers your product",
                "Review your listing"
              ][step]}
            </Typography>

            <Typography sx={{ mt: 1, color: "#777" }}>
              {[
                "Choose the category that best describes your item.",
                "Add a clear title, price, location and product details.",
                "Upload quality photos that help buyers understand your item.",
                "Check everything before making your listing public."
              ][step]}
            </Typography>

            <Box sx={{
              mt: 3, minHeight: 220, p: { xs: 1, md: 2 },
              display: "grid", placeItems: "center",
              bgcolor: "#fffdf9",
              border: "1px dashed #d8c49e",
              borderRadius: 3
            }}>
              {step === 0 ? (
                <Box sx={{ width: "100%" }}>
                  {fetching && !categories.length ? (
                    <Typography>Loading categories...</Typography>
                  ) : error ? (
                    <Typography color="error">{friendlyGraphQLErrorMessage(error.message)}</Typography>
                  ) : (
                    <MarketCategoryTiles
                      categories={categories}
                      categoryImages={categoryImages}
                      selectedCategory={selectedCategory}
                      onSelectCategory={(slug) => {
                        if (slug !== selectedCategory) {
                          setAttributeValues({});
                        }
                        setSelectedCategory(slug);
                      }}
                    />
                  )}
                </Box>
              ) : step === 1 ? (
                <Stack spacing={2.5} sx={{ width: "100%" }}>
                  <TextField
                    fullWidth label="Listing title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Example: Toyota Land Cruiser Prado 2018"
                  />

                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField
                      fullWidth label="Price"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      type="number"
                    />
                    <TextField
                      select fullWidth label="Currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      <MenuItem value="TZS">TZS — Tanzanian Shilling</MenuItem>
                      <MenuItem value="USD">USD — US Dollar</MenuItem>
                    </TextField>
                  </Stack>

                  <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                    <TextField
                      fullWidth label="Country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                    <TextField
                      fullWidth label="Region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                    />
                    <TextField
                      fullWidth label="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </Stack>

                  <TextField
                    fullWidth multiline minRows={5}
                    label="Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the condition, features and important details."
                  />

                  <Box sx={{ pt: 2 }}>
                    <Typography sx={{
                      fontSize: 21,
                      fontWeight: 900,
                      color: "#292929",
                      mb: 1,
                    }}>
                      Category specifications
                    </Typography>

                    {attributesLoading ? (
                      <Typography color="text.secondary">
                        Loading specifications...
                      </Typography>
                    ) : attributesError ? (
                      <Typography color="error">
                        {attributesError.message}
                      </Typography>
                    ) : attributes.length === 0 ? (
                      <Typography color="text.secondary">
                        No additional specifications for this category.
                      </Typography>
                    ) : (
                      <Box sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          md: "repeat(2, minmax(0, 1fr))",
                        },
                        gap: 2,
                        mt: 2,
                      }}>
                        {attributes.map((attribute) => {
                          const value = attributeValues[attribute.key] ?? "";
                          const type = attribute.dataType.toLowerCase();
                          const choices = attributeChoices(attribute.choices);

                          const setValue = (next: string) =>
                            setAttributeValues((previous) => ({
                              ...previous,
                              [attribute.key]: next,
                            }));

                          if (type === "choice" && choices.length) {
                            return (
                              <TextField
                                key={attribute.key}
                                select
                                fullWidth
                                required={attribute.isRequired}
                                label={attribute.label}
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                              >
                                {choices.map((choice) => (
                                  <MenuItem
                                    key={choice.value}
                                    value={choice.value}
                                  >
                                    {choice.label}
                                  </MenuItem>
                                ))}
                              </TextField>
                            );
                          }

                          if (type === "bool") {
                            return (
                              <TextField
                                key={attribute.key}
                                select
                                fullWidth
                                required={attribute.isRequired}
                                label={attribute.label}
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                              >
                                <MenuItem value="true">Yes</MenuItem>
                                <MenuItem value="false">No</MenuItem>
                              </TextField>
                            );
                          }

                          return (
                            <TextField
                              key={attribute.key}
                              fullWidth
                              required={attribute.isRequired}
                              label={attribute.label}
                              type={
                                type === "int" || type === "float"
                                  ? "number"
                                  : "text"
                              }
                              value={value}
                              onChange={(e) => setValue(e.target.value)}
                            />
                          );
                        })}
                      </Box>
                    )}
                  </Box>
                </Stack>
              ) : step === 2 ? (
                <Stack spacing={3} sx={{ width: "100%" }}>
                  {/* SELL_STUDIO_PHOTO_COUNTER_V1 */}
                  <Box>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ mb: 1 }}
                    >
                      <Typography sx={{ fontWeight: 800 }}>
                        Listing photos
                      </Typography>
                      <Typography sx={{ fontWeight: 700, color: "#89734d" }}>
                        {selectedPhotos.length} of 5 photos
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={0.75}>
                      {Array.from({ length: 5 }, (_, index) => (
                        <Box
                          key={index}
                          sx={{
                            flex: 1,
                            height: 7,
                            borderRadius: 10,
                            bgcolor:
                              index < selectedPhotos.length
                                ? "#b58a30"
                                : "#e7e3da",
                          }}
                        />
                      ))}
                    </Stack>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 1 }}
                    >
                      1 cover photo + 4 gallery photos. Maximum 2 MB each.
                    </Typography>
                  </Box>

                  <Box
                    component="label"
                    sx={{
                      minHeight: 200,
                      p: 3,
                      display: "grid",
                      placeItems: "center",
                      textAlign: "center",
                      bgcolor: "#fffaf0",
                      border: "2px dashed #c8a35d",
                      borderRadius: 3,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      hidden
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(event) => {
                        handleSelectPhotos(event.target.files);
                        event.target.value = "";
                      }}
                    />

                    <Stack spacing={1} alignItems="center">
                      <Typography sx={{
                        fontSize: 22,
                        fontWeight: 900,
                        color: "#30291c",
                      }}>
                        Add product photos
                      </Typography>

                      <Typography sx={{ color: "#777" }}>
                        Click here to choose multiple images
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        Your first selected photo will be the cover.
                      </Typography>
                    </Stack>
                  </Box>

                  {selectedPhotos.length > 0 && (
                    <>
                      <Typography sx={{ fontWeight: 800 }}>
                        {selectedPhotos.length} selected photo(s)
                      </Typography>

                      <Box sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, minmax(0, 1fr))",
                          md: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 2,
                      }}>
                        {selectedPhotos.map((file, index) => (
                          <Paper
                            key={`${file.name}-${index}`}
                            variant="outlined"
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move";
                              setDraggedPhotoIndex(index);
                            }}
                            onDragOver={(event) => {
                              event.preventDefault();
                              event.dataTransfer.dropEffect = "move";
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              if (draggedPhotoIndex !== null) {
                                movePhoto(draggedPhotoIndex, index);
                              }
                              setDraggedPhotoIndex(null);
                            }}
                            onDragEnd={() => setDraggedPhotoIndex(null)}
                            sx={{
                              overflow: "hidden",
                              borderRadius: 3,
                              cursor: "grab",
                              userSelect: "none",
                              border: draggedPhotoIndex === index
                                ? "2px solid #b58b35"
                                : index === 0
                                  ? "2px solid #d4af37"
                                  : "1px solid #e5e0d7",
                              opacity: draggedPhotoIndex === index ? 0.5 : 1,
                              transition: "border .15s, opacity .15s",
                            }}
                          >
                            <Box
                              component="img"
                              src={photoPreviews[index]}
                              alt={file.name}
                              sx={{
                                width: "100%",
                                height: 160,
                                objectFit: "cover",
                                display: "block",
                                bgcolor: "#eee",
                              }}
                            />

                            <Stack spacing={1} sx={{ p: 1.5 }}>
                              <Typography sx={{
                                fontSize: 12,
                                fontWeight: 800,
                              }}>
                                {index === 0
                                  ? "Cover photo"
                                  : `Photo ${index + 1}`}
                              </Typography>

                              <Button
                                size="small"
                                color="error"
                                onClick={() => removeSelectedPhoto(index)}
                              >
                                Remove
                              </Button>
                            </Stack>
                          </Paper>
                        ))}
                      </Box>
                    </>
                  )}

                  <Typography variant="caption" color="text.secondary">
                    Drag photos to rearrange them. The first photo
                    becomes your cover image. Photos are still local
                    previews and have not yet been uploaded.
                  </Typography>
                </Stack>
              ) : (
                // MAKUTANONI_LISTING_VISUAL_PREVIEW_V2
                <Stack spacing={2.5} sx={{ width: "100%", minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, color: "#666" }}>
                    Preview how buyers will see your listing.
                  </Typography>

                  <Box sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      md: "minmax(0, 1.15fr) minmax(0, 0.85fr)"
                    },
                    gap: 2.5,
                    alignItems: "start"
                  }}>
                    <Stack spacing={1.25} sx={{ minWidth: 0 }}>
                      <Box component="img"
                        src={photoPreviews[previewIndex] || photoPreviews[0]}
                        alt={title}
                        sx={{
                          width: "100%",
                          aspectRatio: "4 / 3",
                          objectFit: "contain",
                          bgcolor: "#F1F1F1",
                          border: "1px solid #E4E4E4",
                          display: "block"
                        }}
                      />

                      <Stack direction="row" spacing={1}
                        sx={{ overflowX: "auto", pb: 0.5 }}>
                        {photoPreviews.map((url, index) => (
                          <Box key={url} component="button"
                            type="button"
                            aria-label={`Preview photo ${index + 1}`}
                            aria-pressed={previewIndex === index}
                            onClick={() => setPreviewIndex(index)}
                            sx={{
                              p: 0, cursor: "pointer",
                              flexShrink: 0,
                              bgcolor: "#FFF",
                              border: previewIndex === index
                                ? "2px solid #171717"
                                : "1px solid #DDD"
                            }}>
                            <Box component="img" src={url}
                              alt={`Listing photo ${index + 1}`}
                              sx={{
                                width: 64, height: 64,
                                objectFit: "cover", display: "block"
                              }}
                            />
                          </Box>
                        ))}
                      </Stack>
                    </Stack>

                    <Stack spacing={1.5} sx={{
                      minWidth: 0,
                      border: "1px solid #E4E4E4",
                      bgcolor: "#FFF",
                      p: { xs: 2, md: 3 }
                    }}>
                      <Typography sx={{
                        color: "#777", fontSize: 11,
                        letterSpacing: 1.2
                      }}>
                        MAKUTANONI MARKETPLACE
                      </Typography>

                      <Typography sx={{
                        fontSize: { xs: 24, md: 30 },
                        fontWeight: 700,
                        overflowWrap: "anywhere"
                      }}>
                        {title}
                      </Typography>

                      <Typography sx={{ fontSize: 23, fontWeight: 700 }}>
                        {currency} {Number(price).toLocaleString(undefined, {
                          maximumFractionDigits: 2
                        })}
                      </Typography>

                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <RoomRoundedIcon sx={{ fontSize: 17, color: "#777" }} />
                        <Typography sx={{ fontSize: 13, color: "#666" }}>
                          {Array.from(new Set([city, region, country].filter(Boolean))).join(", ")}
                        </Typography>
                      </Stack>

                      <Box sx={{ borderTop: "1px solid #E4E4E4", pt: 2 }}>
                        <Typography sx={{ fontWeight: 700, mb: 1.5 }}>
                          Specifications
                        </Typography>

                        <Box sx={{
                          display: "grid",
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: 1.5
                        }}>
                          {attributes.filter(
                            (attribute) => attributeValues[attribute.key]?.trim()
                          ).map((attribute) => (
                            <Box key={attribute.key}>
                              <Typography sx={{ fontSize: 12, color: "#777" }}>
                                {attribute.label}
                              </Typography>
                              <Typography sx={{
                                fontSize: 14, fontWeight: 600,
                                overflowWrap: "anywhere"
                              }}>
                                {attributeChoices(attribute.choices).find(
                                  (choice) => choice.value === attributeValues[attribute.key]
                                )?.label ?? (
                                  attribute.dataType.toLowerCase() === "bool"
                                    ? attributeValues[attribute.key] === "true" ? "Yes" : "No"
                                    : attributeValues[attribute.key]
                                )}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      </Box>

                      <Box sx={{ borderTop: "1px solid #E4E4E4", pt: 2 }}>
                        <Typography sx={{ fontWeight: 700, mb: 1 }}>
                          Description
                        </Typography>
                        <Typography sx={{
                          fontSize: 14, lineHeight: 1.7,
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere"
                        }}>
                          {description}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>

                  <Box sx={{ bgcolor: "#F7F7F7", p: 2, border: "1px solid #E4E4E4" }}>
                    <Typography sx={{ fontSize: 13, color: "#555" }}>
                      Your listing will be reviewed before publication.
                      Check your information carefully before submitting.
                    </Typography>
                  </Box>
                </Stack>
              )}
            </Box>

            {saveError && (
              <Typography color="error" sx={{ mt: 2 }}>
                {saveError}
              </Typography>
            )}

            <Stack direction="row" justifyContent="space-between" sx={{ mt: 4 }}>
              <Button
                disabled={step === 0 || saving || uploadingPhotos || submitting}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                sx={{ color: "#555", fontWeight: 800 }}
              >
                Back
              </Button>

              <Button
                variant="contained"
                endIcon={<ArrowForwardRoundedIcon />}
                // MAKUTANONI_SELLER_SUBMIT_BUTTON_V1
                disabled={
                  saving || uploadingPhotos || submitting ||
                  (step === 3 && (
                    submitting ||
                    submitted ||
                    !listingId ||
                    uploadingPhotos ||
                    selectedPhotos.length === 0 ||
                    uploadedPhotoCount !== selectedPhotos.length
                  )) ||
                  (step === 0 && !selectedCategory) ||
                  (step === 1 && (
                    title.trim().length < 3 ||
                    !price.trim() ||
                    !Number.isFinite(Number(price)) ||
                    Number(price) <= 0 ||
                    !country.trim() ||
                    !region.trim() ||
                    !city.trim() ||
                    !description.trim() ||
                    !attributesReady
                  ))
                }
                onClick={
                  step === 3
                    ? handleSubmitListing
                    : handleStudioContinue
                }
                sx={{
                  bgcolor: "#b58b35",
                  color: "#fff",
                  fontWeight: 900,
                  borderRadius: 2,
                  px: 3,
                  "&:hover": { bgcolor: "#98712a" }
                }}
              >
                {step === 3
                  ? submitted
                    ? "Submitted for Review"
                    : submitting
                      ? "Submitting..."
                      : "Submit for Review"
                  : "Continue"}
              </Button>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
