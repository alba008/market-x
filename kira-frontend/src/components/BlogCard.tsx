import { Card, CardContent, Typography, Box, Chip, Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";
import type { BlogPost } from "../blog/types";

export default function BlogCard({ post }: { post: BlogPost }) {
  const navigate = useNavigate();
  return (
    <Card component="article" onClick={() => navigate(`/blog/${post.slug}`)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/blog/${post.slug}`); } }} tabIndex={0} role="link" aria-label={`Read ${post.title}`}
      sx={{ cursor: "pointer", height: "100%", display: "flex", flexDirection: "column", bgcolor: "#FFFFFF", color: "#171717", border: "1px solid #E4E4E4", borderRadius: 2, overflow: "hidden", boxShadow: "0 5px 22px rgba(0,0,0,.045)", transition: "transform .2s, box-shadow .2s", "&:hover": { transform: "translateY(-3px)", boxShadow: "0 15px 35px rgba(0,0,0,.11)" }, "&:focus-visible": { outline: "3px solid #777", outlineOffset: 2 } }}>
      <Box sx={{ height: { xs: 125, sm: 180, md: 215 }, position: "relative", bgcolor: "#E8E8E8", backgroundImage: post.coverImage ? `url("${post.coverImage}")` : "none", backgroundSize: "cover", backgroundPosition: "center" }}>
        <Chip label={post.category} size="small" sx={{ position: "absolute", top: 10, left: 10, bgcolor: "rgba(255,255,255,.95)", color: "#171717", fontWeight: 750, border: "1px solid #E4E4E4", maxWidth: "90%" }} />
      </Box>
      <CardContent sx={{ p: { xs: 1.4, md: 2.2 }, flexGrow: 1, "&:last-child": { pb: { xs: 1.4, md: 2.2 } } }}>
        <Stack spacing={1}>
          <Typography sx={{ color: "#737373", fontSize: { xs: 10, md: 12 } }}>{post.readingMinutes ? `${post.readingMinutes} min read · ` : ""}{new Date(post.publishedAt).toLocaleDateString()}</Typography>
          <Typography sx={{ color: "#171717", fontWeight: 850, fontSize: { xs: 13, sm: 16, md: 18 }, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{post.title}</Typography>
          <Typography sx={{ color: "#666", fontSize: { xs: 11, md: 13 }, lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: { xs: 2, md: 3 }, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{post.excerpt}</Typography>
          <Typography sx={{ color: "#171717", fontWeight: 800, fontSize: 12, pt: .5 }}>Read article →</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
