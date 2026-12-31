import { Container, Typography, Box, Stack } from "@mui/material";
import { getAllPosts } from "../blog/helpers";
import BlogCard from "../components/BlogCard";
import AdBanner from "../components/AdBanner";

export default function BlogIndexPage() {
  const posts = getAllPosts();
  return (
    <Box sx={{ bgcolor: "#F7F7F7", minHeight: "75vh", color: "#171717", pb: 7 }}>
      <Box sx={{ bgcolor: "#171717", color: "white", py: { xs: 5, md: 8 }, borderBottom: "1px solid #404040" }}>
        <Container maxWidth="lg"><Stack spacing={1.4}>
          <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: "#BDBDBD" }}>MAKUTANONI JOURNAL</Typography>
          <Typography component="h1" sx={{ fontWeight: 900, letterSpacing: "-.045em", fontSize: { xs: 34, md: 54 }, lineHeight: 1.08 }}>Stories, guides & insights.</Typography>
          <Typography sx={{ maxWidth: 590, color: "#D0D0D0", fontSize: { xs: 14, md: 16 }, lineHeight: 1.7 }}>Explore marketplace knowledge, practical buying advice, and stories worth sharing.</Typography>
        </Stack></Container>
      </Box>
      <Container maxWidth="lg" sx={{ pt: { xs: 3, md: 5 } }}>
        <Box sx={{ mb: { xs: 3, md: 4 }, border: "1px solid #E4E4E4", borderRadius: 2, bgcolor: "white", p: 1.5 }}><AdBanner /></Box>
        <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 2.5 }}>
          <Typography component="h2" sx={{ fontSize: { xs: 22, md: 27 }, fontWeight: 850, letterSpacing: "-.035em" }}>Latest articles</Typography>
          <Typography sx={{ color: "#737373", fontSize: 12 }}>{posts.length} articles</Typography>
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))" }, gap: { xs: 1.3, md: 2.5 } }}>
          {posts.map((post) => <BlogCard key={post.slug} post={post} />)}
        </Box>
      </Container>
    </Box>
  );
}
