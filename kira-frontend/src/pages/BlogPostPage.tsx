// src/pages/BlogPostPage.tsx
import { Container, Typography, Box, Chip, Stack, Divider, Alert, Button } from "@mui/material";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link as RouterLink } from "react-router-dom";
import { getPostBySlug } from "../blog/helpers";

/** ---------------------------------------
 * Local-only (no backend) view counter
 * - per device/browser
 * - debounced by TTL to avoid refresh spam
 * -------------------------------------- */
function fmtCount(n: unknown) {
  const v = Number(n ?? 0);
  if (!Number.isFinite(v) || v < 0) return "0";
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(v);
}

function safeKey(s: string) {
  return (s || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
}

const VIEW_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function useLocalBlogViews(slug: string) {
  const [views, setViews] = useState<number>(0);
  const didRun = useRef(false);

  const key = useMemo(() => `blog:view:${safeKey(slug)}`, [slug]);
  const lastKey = useMemo(() => `blog:view:last:${safeKey(slug)}`, [slug]);

  useEffect(() => {
    if (!slug) return;

    // read current
    try {
      const raw = localStorage.getItem(key);
      const n = raw ? Number(raw) : 0;
      setViews(Number.isFinite(n) ? n : 0);
    } catch {
      setViews(0);
    }
  }, [key, slug]);

  useEffect(() => {
    if (!slug) return;
    if (didRun.current) return; // StrictMode guard
    didRun.current = true;

    try {
      const now = Date.now();
      const last = Number(localStorage.getItem(lastKey) || "0");
      const shouldInc = !Number.isFinite(last) || now - last > VIEW_TTL_MS;

      if (!shouldInc) return;

      const curr = Number(localStorage.getItem(key) || "0");
      const next = Number.isFinite(curr) ? curr + 1 : 1;

      localStorage.setItem(key, String(next));
      localStorage.setItem(lastKey, String(now));
      setViews(next);
    } catch {
      // ignore if storage blocked
    }
  }, [key, lastKey, slug]);

  return views;
}

export default function BlogPostPage() {
  const { slug } = useParams();
  const slugStr = String(slug || "").trim();
  const post = getPostBySlug(slugStr);

  // ✅ local-only view count (no backend)
  const views = useLocalBlogViews(slugStr);

  const metaDate = useMemo(() => {
    if (!post?.publishedAt) return "";
    const d = new Date(post.publishedAt);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString();
  }, [post?.publishedAt]);

  if (!post) {
    return (
      <Container sx={{ py: { xs: 2, md: 4 } }}>
        <Stack spacing={1.2}>
          <Typography sx={{ fontWeight: 1100, fontSize: 20 }}>Post not found</Typography>
          <Typography sx={{ opacity: 0.8 }}>This article may have been moved or the link is incorrect.</Typography>
          <Box>
            <Button component={RouterLink} to="/blog" variant="outlined" sx={{ fontWeight: 900, borderRadius: 2.2 }}>
              Back to blog
            </Button>
          </Box>
        </Stack>
      </Container>
    );
  }

  return (
    <Container sx={{ py: { xs: 2, md: 4 }, maxWidth: "md" }}>
      <Stack spacing={1}>
        {/* META ROW */}
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
          <Chip size="small" label={post.category} />

          {metaDate ? (
            <Typography sx={{ fontSize: 12.5, opacity: 0.7 }}>{metaDate}</Typography>
          ) : null}

          {post.readingMinutes ? (
            <Typography sx={{ fontSize: 12.5, opacity: 0.7 }}>• {post.readingMinutes} min read</Typography>
          ) : null}

          {/* ✅ Views (no backend) */}
          <Typography
            sx={{
              fontSize: 12.5,
              opacity: 0.85,
              display: "inline-flex",
              alignItems: "center",
              gap: 0.6,
              ml: 0.5,
            }}
            title="Views (local device)"
          >
            • <VisibilityRoundedIcon sx={{ fontSize: 16, opacity: 0.85 }} /> {fmtCount(views)} views
          </Typography>
        </Stack>

        <Typography sx={{ fontWeight: 1100, fontSize: { xs: 22, md: 28 }, lineHeight: 1.15 }}>
          {post.title}
        </Typography>

        <Typography sx={{ opacity: 0.85 }}>{post.excerpt}</Typography>

        {/* ✅ Sensitive/Disclaimer banner */}
        <Alert
          severity="warning"
          sx={{
            mt: 1.2,
            borderRadius: 1,
            border: "1px solid rgba(244,246,248,0.14)",
            bgcolor: "rgba(255, 193, 7, 0.08)",
            color: "rgba(244,246,248,0.92)",
            "& .MuiAlert-icon": { color: "rgba(255, 193, 7, 0.95)" },
          }}
        >
          These guides are general educational tips. Always verify ownership documents and local requirements. Avoid
          sending deposits to unknown sellers. If you suspect fraud, stop the transaction and report it.
        </Alert>

        <Divider sx={{ my: 2 }} />

        {post.coverImage ? (
          <Box
            sx={{
              height: { xs: 350, md: 340 },
              borderRadius: 1,
              overflow: "hidden",
              mb: 2,
              backgroundImage: `url("${post.coverImage}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              border: "1px solid rgba(244,246,248,0.10)",
            }}
          />
        ) : null}

        <Box
          sx={{
            "& h2": { mt: 2, mb: 1 },
            "& p": { mb: 1 },
            "& ul": { pl: 2.5, mb: 1.5 },
          }}
          dangerouslySetInnerHTML={{ __html: post.content }}
        />
      </Stack>
    </Container>
  );
}
