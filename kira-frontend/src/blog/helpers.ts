import { BLOG_POSTS } from "./posts";

export function getAllPosts() {
  return [...BLOG_POSTS].sort(
    (a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt))
  );
}

export function getPostBySlug(slug: string) {
  const s = String(slug || "").trim().toLowerCase();
  if (!s) return null;

  return (
    BLOG_POSTS.find((p) => String(p.slug || "").trim().toLowerCase() === s) || null
  );
}

export function getLatestPosts(limit = 3) {
  return getAllPosts().slice(0, limit);
}
