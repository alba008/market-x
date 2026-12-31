import { friendlyGraphQLErrorMessage } from "../../graphql/friendlyErrors";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { gql, useMutation, useQuery } from "urql";
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  Stack,
  Typography,
  CircularProgress,
  IconButton,
  Tooltip,
  LinearProgress,
} from "@mui/material";

import StarRoundedIcon from "@mui/icons-material/StarRounded";
import StarBorderRoundedIcon from "@mui/icons-material/StarBorderRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

type Img = {
  id: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  isCover?: boolean | null;
  sortOrder?: number | null;
};

const MY_LISTING_IMAGES_QUERY = gql`
  query MyListing($id: ID!) {
    myListing(listingId: $id) {
      id
      title
      images {
        id
        imageUrl
        thumbnailUrl
        isCover
        sortOrder
      }
    }
  }
`;

const SET_COVER_MUTATION = gql`
  mutation SetListingCoverImage($imageId: ID!) {
    setListingCoverImage(imageId: $imageId)
  }
`;

const DELETE_IMAGE_MUTATION = gql`
  mutation DeleteListingImage($imageId: ID!) {
    deleteListingImage(imageId: $imageId)
  }
`;

const REORDER_IMAGES_MUTATION = gql`
  mutation ReorderListingImages($listingId: ID!, $imageIds: [ID!]!) {
    reorderListingImages(listingId: $listingId, imageIds: $imageIds)
  }
`;

function move<T>(arr: T[], from: number, to: number) {
  const copy = [...arr];
  const item = copy.splice(from, 1)[0];
  copy.splice(to, 0, item);
  return copy;
}

function getApiBase(): string {
  const env = (import.meta as any).env || {};
  const base = env.VITE_API_BASE_URL || env.VITE_API_URL || "";
  return String(base).replace(/\/+$/, "");
}

/**
 * ✅ SAME REST UPLOAD LOGIC as DealerPostListingPage
 * Backend expects:
 *   request.FILES.get("image")
 *   request.data: is_cover, sort_order
 *
 * URL:
 *   POST {API_BASE}/api/listings/{listingId}/images/
 */
async function uploadListingImageREST(params: {
  listingId: string;
  file: File;
  isCover: boolean;
  sortOrder: number;
}) {
  const { listingId, file, isCover, sortOrder } = params;

  const base = getApiBase();
  if (!base) throw new Error("Missing VITE_API_BASE_URL in .env");

  // ✅ match your other page (you said it works)
  const access = localStorage.getItem("accessToken");
  if (!access) throw new Error("Not authenticated (missing accessToken).");

  const fd = new FormData();
  fd.append("image", file); // must match backend field name
  fd.append("is_cover", isCover ? "true" : "false");
  fd.append("sort_order", String(sortOrder));

  const res = await fetch(`${base}/api/listings/${listingId}/images/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}` },
    body: fd,
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Upload failed (${res.status}). ${txt}`.trim());
  }

  // Expected to return an image object that your backend provides
  return (await res.json()) as Img;
}

export default function DealerImagesPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const listingId = (params.get("listing") || "").trim();

  const [{ data, fetching, error }, reexec] = useQuery<{
    myListing: { id: string; title?: string | null; images: Img[] } | null;
  }>({
    query: MY_LISTING_IMAGES_QUERY,
    variables: { id: listingId },
    pause: !listingId,
    requestPolicy: "cache-and-network",
  });

  const [, setCover] = useMutation(SET_COVER_MUTATION);
  const [, deleteImage] = useMutation(DELETE_IMAGE_MUTATION);
  const [, reorderImages] = useMutation(REORDER_IMAGES_MUTATION);

  const listing = data?.myListing ?? null;

  const initialImages = useMemo(() => listing?.images ?? [], [listing?.images]);
  const [localImages, setLocalImages] = useState<Img[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [msg, setMsg] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadQueue, setUploadQueue] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  // local previews for queued files
  const [queuePreviews, setQueuePreviews] = useState<Array<{ name: string; url: string }>>([]);

  useEffect(() => {
    setLocalImages(initialImages);
  }, [initialImages]);

  // clean up preview object URLs
  useEffect(() => {
    return () => {
      queuePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasChanges = useMemo(() => {
    const a = initialImages.map((x) => x.id).join(",");
    const b = localImages.map((x) => x.id).join(",");
    return a !== b;
  }, [initialImages, localImages]);

  const dragFrom = useRef<string | null>(null);

  const onDragStart = (id: string) => {
    dragFrom.current = id;
  };

  const onDrop = (targetId: string) => {
    const fromId = dragFrom.current;
    dragFrom.current = null;
    if (!fromId || fromId === targetId) return;

    const fromIdx = localImages.findIndex((x) => x.id === fromId);
    const toIdx = localImages.findIndex((x) => x.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    setLocalImages((prev) => move(prev, fromIdx, toIdx));
  };

  const handleSetCover = async (imageId: string) => {
    setMsg("");
    setBusyId(imageId);
    try {
      const res = await setCover({ imageId });
      if (res.error) throw res.error;
      setMsg("Cover image updated.");
      reexec({ requestPolicy: "network-only" });
    } catch (e: any) {
      setMsg(e?.message || "Failed to set cover.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (imageId: string) => {
    if (!confirm("Delete this image?")) return;
    setMsg("");
    setBusyId(imageId);
    try {
      const res = await deleteImage({ imageId });
      if (res.error) throw res.error;
      setMsg("Image deleted.");
      reexec({ requestPolicy: "network-only" });
    } catch (e: any) {
      setMsg(e?.message || "Failed to delete image.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveOrder = async () => {
    if (!listingId) return;
    setMsg("");
    setSavingOrder(true);
    try {
      const imageIds = localImages.map((x) => x.id);
      const res = await reorderImages({ listingId, imageIds });
      if (res.error) throw res.error;
      setMsg("Order saved.");
      reexec({ requestPolicy: "network-only" });
    } catch (e: any) {
      setMsg(e?.message || "Failed to save order.");
    } finally {
      setSavingOrder(false);
    }
  };

  const handleReset = () => {
    setMsg("");
    setLocalImages(initialImages);
  };

  const onPickFiles = () => fileInputRef.current?.click();

  const onFilesSelected = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (arr.length === 0) return;

    // previews
    const newPreviews = arr.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));
    setQueuePreviews((prev) => [...prev, ...newPreviews]);

    setUploadQueue((prev) => [...prev, ...arr]);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeQueued = (idx: number) => {
    setUploadQueue((prev) => prev.filter((_, i) => i !== idx));
    setQueuePreviews((prev) => {
      const removed = prev[idx];
      if (removed) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const clearQueue = () => {
    queuePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    setQueuePreviews([]);
    setUploadQueue([]);
  };

  /**
   * ✅ Upload with REST endpoint instead of GraphQL multipart
   * - First file in an empty gallery becomes cover
   * - sortOrder continues after existing images
   */
  const uploadNow = async () => {
    if (!listingId || uploadQueue.length === 0) return;

    setMsg("");
    setUploading(true);
    setUploadPct(5);

    try {
      // existing server images count (so we set cover only if none exists)
      const existingHasCover = localImages.some((x) => x.isCover);

      const baseOrder = localImages.length; // append
      const total = uploadQueue.length;

      const newly: Img[] = [];

      for (let i = 0; i < total; i++) {
        const f = uploadQueue[i];

        const isCover = !existingHasCover && localImages.length === 0 && i === 0;
        const sortOrder = baseOrder + i;

        const uploaded = await uploadListingImageREST({
          listingId,
          file: f,
          isCover,
          sortOrder,
        });

        newly.push(uploaded);
        setUploadPct(Math.min(95, Math.round(((i + 1) / total) * 90) + 5));
      }

      setMsg("Upload complete.");
      clearQueue();

      // Re-fetch to get fresh image URLs + thumbnails + cover flags from server
      reexec({ requestPolicy: "network-only" });

      setUploadPct(100);
    } catch (e: any) {
      setMsg(e?.message || "Upload failed.");
    } finally {
      setTimeout(() => setUploadPct(0), 700);
      setUploading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
            Images
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Upload, reorder, set cover, and delete listing photos.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
          onClick={() => navigate("/dealer/listings")}
        >
          Back to listings
        </Button>
      </Stack>

      {error ? (
        <Typography color="error" sx={{ mb: 2 }}>
          {friendlyGraphQLErrorMessage(error.message)}
        </Typography>
      ) : null}

      {msg ? (
        <Typography
          sx={{ mb: 2, whiteSpace: "pre-wrap" }}
          color={msg.toLowerCase().includes("fail") ? "error" : "text.secondary"}
        >
          {msg}
        </Typography>
      ) : null}

      {!listingId ? (
        <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
          <CardContent sx={{ p: 3 }}>
            <Typography sx={{ fontWeight: 950 }}>Pick a listing first</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Open a listing and click “Manage images” to load this page with a listing id.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              alignItems={{ xs: "stretch", md: "center" }}
              justifyContent="space-between"
              spacing={1}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 950 }} noWrap>
                  {listing?.title || `Listing #${listingId}`}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Drag to reorder. Star = cover. Trash = delete.
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end" flexWrap="wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => onFilesSelected(e.target.files)}
                />

                <Button
                  startIcon={<CloudUploadRoundedIcon />}
                  variant="contained"
                  onClick={onPickFiles}
                  disabled={uploading}
                  sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
                >
                  Pick images
                </Button>

                <Button
                  variant="outlined"
                  onClick={uploadNow}
                  disabled={uploading || uploadQueue.length === 0}
                  sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
                >
                  {uploading ? "Uploading…" : `Upload (${uploadQueue.length})`}
                </Button>

                <Tooltip title="Refresh">
                  <span>
                    <IconButton
                      onClick={() => reexec({ requestPolicy: "network-only" })}
                      disabled={fetching || uploading}
                      sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}
                    >
                      <RefreshRoundedIcon />
                    </IconButton>
                  </span>
                </Tooltip>

                <Button
                  startIcon={<SaveRoundedIcon />}
                  variant="contained"
                  disabled={!hasChanges || savingOrder || uploading}
                  onClick={handleSaveOrder}
                  sx={{ textTransform: "none", fontWeight: 950, borderRadius: 2.5, boxShadow: 0 }}
                >
                  {savingOrder ? "Saving…" : "Save order"}
                </Button>

                <Button
                  variant="outlined"
                  disabled={!hasChanges || savingOrder || uploading}
                  onClick={handleReset}
                  sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
                >
                  Reset
                </Button>
              </Stack>
            </Stack>

            {uploading && uploadPct > 0 ? (
              <Box sx={{ mt: 2 }}>
                <LinearProgress variant="determinate" value={uploadPct} />
              </Box>
            ) : null}

            {uploadQueue.length > 0 ? (
              <Box
                sx={{
                  mt: 2,
                  p: 1.25,
                  borderRadius: 2.5,
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "action.hover",
                }}
              >
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                  <Typography sx={{ fontWeight: 950 }}>Upload queue</Typography>
                  <Button
                    size="small"
                    onClick={clearQueue}
                    disabled={uploading}
                    sx={{ textTransform: "none", fontWeight: 900 }}
                  >
                    Clear
                  </Button>
                </Stack>

                {/* queue previews */}
                <Box
                  sx={{
                    display: "grid",
                    gap: 1,
                    gridTemplateColumns: { xs: "repeat(3, 1fr)", sm: "repeat(6, 1fr)", md: "repeat(8, 1fr)" },
                  }}
                >
                  {queuePreviews.map((p, i) => (
                    <Box
                      key={`${p.url}-${i}`}
                      sx={{
                        borderRadius: 2,
                        overflow: "hidden",
                        border: "1px solid rgba(0,0,0,0.12)",
                        position: "relative",
                        aspectRatio: "1 / 1",
                        backgroundImage: `url("${p.url}")`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                      title={p.name}
                    >
                      <IconButton
                        size="small"
                        onClick={() => removeQueued(i)}
                        disabled={uploading}
                        sx={{
                          position: "absolute",
                          top: 6,
                          right: 6,
                          bgcolor: "rgba(0,0,0,0.55)",
                          color: "white",
                          "&:hover": { bgcolor: "rgba(0,0,0,0.7)" },
                        }}
                      >
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </Box>
            ) : null}

            <Divider sx={{ my: 2 }} />

            {fetching ? (
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
                <CircularProgress size={18} />
                <Typography color="text.secondary">Loading…</Typography>
              </Stack>
            ) : null}

            <Box
              sx={{
                mt: 1,
                display: "grid",
                gap: 1.25,
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(5, 1fr)" },
              }}
            >
              {localImages.map((im, idx) => {
                const url = im.thumbnailUrl || im.imageUrl || "";
                const isBusy = busyId === im.id;

                return (
                  <Box
                    key={im.id}
                    draggable={!uploading}
                    onDragStart={() => onDragStart(im.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => onDrop(im.id)}
                    sx={{
                      borderRadius: 2.5,
                      border: "1px solid",
                      borderColor: "divider",
                      overflow: "hidden",
                      position: "relative",
                      aspectRatio: "1 / 1",
                      background: "rgba(255,255,255,0.04)",
                      backgroundImage: url ? `url("${url}")` : "none",
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      cursor: uploading ? "default" : "grab",
                      opacity: isBusy ? 0.6 : 1,
                    }}
                  >
                    {im.isCover ? (
                      <Box
                        sx={{
                          position: "absolute",
                          top: 8,
                          left: 8,
                          px: 1,
                          py: 0.5,
                          borderRadius: 999,
                          bgcolor: "rgba(0,0,0,0.55)",
                          color: "white",
                          fontSize: 12,
                          fontWeight: 900,
                        }}
                      >
                        Cover
                      </Box>
                    ) : null}

                    <Box
                      sx={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        p: 0.75,
                        display: "flex",
                        gap: 0.5,
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: "linear-gradient(180deg, rgba(0,0,0,0.0), rgba(0,0,0,0.55))",
                      }}
                    >
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Tooltip title={im.isCover ? "Cover image" : "Set as cover"}>
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleSetCover(im.id)}
                              disabled={isBusy || uploading}
                              sx={{ color: "white" }}
                            >
                              {im.isCover ? <StarRoundedIcon /> : <StarBorderRoundedIcon />}
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Delete">
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleDelete(im.id)}
                              disabled={isBusy || uploading}
                              sx={{ color: "white" }}
                            >
                              <DeleteOutlineRoundedIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>

                      <Stack direction="row" spacing={0.25}>
                        <Tooltip title="Move up">
                          <span>
                            <IconButton
                              size="small"
                              disabled={idx === 0 || isBusy || uploading}
                              onClick={() => setLocalImages((prev) => move(prev, idx, idx - 1))}
                              sx={{ color: "white" }}
                            >
                              <ArrowUpwardRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Move down">
                          <span>
                            <IconButton
                              size="small"
                              disabled={idx === localImages.length - 1 || isBusy || uploading}
                              onClick={() => setLocalImages((prev) => move(prev, idx, idx + 1))}
                              sx={{ color: "white" }}
                            >
                              <ArrowDownwardRoundedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </Box>

                    <Box
                      sx={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        width: 26,
                        height: 26,
                        borderRadius: 999,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "rgba(0,0,0,0.55)",
                        color: "white",
                        fontSize: 12,
                        fontWeight: 950,
                      }}
                      title="Order"
                    >
                      {idx + 1}
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {!fetching && localImages.length === 0 ? (
              <Typography color="text.secondary" sx={{ mt: 2 }}>
                No images yet.
              </Typography>
            ) : null}
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
