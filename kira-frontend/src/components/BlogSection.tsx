import { Box, Button, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { getLatestPosts } from "../blog/helpers";
import BlogCard from "./BlogCard";

export default function BlogSection() {
  const nav = useNavigate();
  const posts = getLatestPosts(3);

  return (
    <Box sx={{ mt: { xs: 2.2, md: 3 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography sx={{ fontWeight: 1000, fontSize: { xs: 16, md: 18 } }}>
          Blog & Guides
        </Typography>
        <Button onClick={() => nav("/blog")} sx={{ fontWeight: 950 }}>
          View all
        </Button>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gap: { xs: 2, md: 3 },
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
        }}
      >
        {posts.map((p) => (
          <BlogCard key={p.slug} post={p} />
        ))}
      </Box>
    </Box>
  );
}
