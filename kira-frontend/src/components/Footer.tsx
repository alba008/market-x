// src/components/Footer.tsx

import {
    Box,
    Container,
    Typography,
    Stack,
    IconButton,
    Divider,
    Grid,
    Link,
  } from "@mui/material";
  
  import {
    Facebook,
    Instagram,
    LinkedIn,
    X,
    Email,
    Phone,
    LocationOn,
  } from "@mui/icons-material";
  
  import { Link as RouterLink } from "react-router-dom";
  
  export default function Footer() {
    const year = new Date().getFullYear();
  
    return (
      <Box
        component="footer"
        sx={{
          mt: 8,
          background:
            "linear-gradient(180deg, #FAFAFA 0%, #F3F4F6 100%)",
          color: "#171717",
          borderTop: "1px solid #E5E7EB",
        }}
      >
        <Container maxWidth="xl">
          {/* TOP SECTION */}
          <Grid
            container
            spacing={{ xs: 5, md: 4 }}
            sx={{
              py: { xs: 6, md: 8 },
            }}
          >
            {/* BRAND */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  letterSpacing: "-1px",
                  mb: 2,
                  fontSize: { xs: "2rem", md: "2.5rem" },
                }}
              >
                Makutanoni
              </Typography>
  
              <Typography
                variant="body1"
                sx={{
                  color: "#52525B",
                  lineHeight: 1.9,
                  maxWidth: 420,
                  fontSize: { xs: "0.95rem", md: "1rem" },
                }}
              >
                A modern marketplace built for discovering vehicles,
                electronics, fashion, homes, and more in one seamless platform.
              </Typography>
  
              {/* SOCIAL ICONS */}
              <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
                {[Facebook, Instagram, X, LinkedIn].map((Icon, idx) => (
                  <IconButton
                    key={idx}
                    sx={{
                      bgcolor: "#FFFFFF",
                      color: "#171717",
                      border: "1px solid #E4E4E7",
                      transition: "all 0.3s ease",
                      width: 46,
                      height: 46,
  
                      "&:hover": {
                        bgcolor: "#171717",
                        color: "#000",
                        transform: "translateY(-4px)",
                      },
                    }}
                  >
                    <Icon />
                  </IconButton>
                ))}
              </Stack>
            </Grid>
  
            {/* EXPLORE */}
            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <Typography
                variant="h6"
                sx={{
                  mb: 2.5,
                  fontWeight: 700,
                  fontSize: "1.1rem",
                }}
              >
                Explore
              </Typography>
  
              <Stack spacing={1.6}>
                {[
                  { label: "Home", path: "/" },
                  { label: "Marketplace", path: "/marketplace" },
                  { label: "Categories", path: "/categories" },
                  { label: "Post Listing", path: "/dealer/post-listing" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    component={RouterLink}
                    to={item.path}
                    underline="none"
                    sx={{
                      color: "#52525B",
                      fontSize: "0.95rem",
                      transition: "all 0.2s ease",
  
                      "&:hover": {
                        color: "#171717",
                        pl: 0.5,
                      },
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </Stack>
            </Grid>
  
            {/* COMPANY */}
            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <Typography
                variant="h6"
                sx={{
                  mb: 2.5,
                  fontWeight: 700,
                  fontSize: "1.1rem",
                }}
              >
                Company
              </Typography>
  
              <Stack spacing={1.6}>
                {[
                  { label: "About", path: "/about" },
                  { label: "Contact", path: "/contact" },
                  { label: "Privacy", path: "/privacy" },
                  { label: "Terms", path: "/terms" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    component={RouterLink}
                    to={item.path}
                    underline="none"
                    sx={{
                      color: "#52525B",
                      fontSize: "0.95rem",
                      transition: "all 0.2s ease",
  
                      "&:hover": {
                        color: "#171717",
                        pl: 0.5,
                      },
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </Stack>
            </Grid>
  
            {/* CONTACT */}
            <Grid size={{ xs: 12, sm: 4, md: 4 }}>
              <Typography
                variant="h6"
                sx={{
                  mb: 2.5,
                  fontWeight: 700,
                  fontSize: "1.1rem",
                }}
              >
                Contact
              </Typography>
  
              <Stack spacing={2.2}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Email sx={{ fontSize: 20 }} />
  
                  <Typography
                    sx={{
                      color: "#52525B",
                      fontSize: "0.95rem",
                      wordBreak: "break-word",
                    }}
                  >
                    support@makutanoni.com
                  </Typography>
                </Stack>
  
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Phone sx={{ fontSize: 20 }} />
  
                  <Typography
                    sx={{
                      color: "#52525B",
                      fontSize: "0.95rem",
                    }}
                  >
                    +1 (720) 281-0748
                  </Typography>
                </Stack>
  
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <LocationOn
                    sx={{
                      fontSize: 20,
                      mt: 0.2,
                    }}
                  />
  
                  <Typography
                    sx={{
                      color: "#52525B",
                      fontSize: "0.95rem",
                      lineHeight: 1.8,
                    }}
                  >
                    Built for modern global commerce and smart digital shopping
                    experiences.
                  </Typography>
                </Stack>
              </Stack>
            </Grid>
          </Grid>
  
          {/* DIVIDER */}
          <Divider
            sx={{
              borderColor: "#E4E4E7",
            }}
          />
  
          {/* BOTTOM */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
            sx={{
              py: 3,
              textAlign: { xs: "center", sm: "left" },
            }}
          >
            <Typography
              sx={{
                color: "#71717A",
                fontSize: "0.9rem",
              }}
            >
              © {year} Makutanoni. All rights reserved.
            </Typography>
  
            <Stack
              direction="row"
              spacing={3}
              flexWrap="wrap"
              justifyContent="center"
            >
              {["Privacy", "Terms", "Cookies"].map((item) => (
                <Typography
                  key={item}
                  sx={{
                    color: "#71717A",
                    fontSize: "0.9rem",
                    cursor: "pointer",
                    transition: "0.2s ease",
  
                    "&:hover": {
                      color: "#171717",
                    },
                  }}
                >
                  {item}
                </Typography>
              ))}
            </Stack>
          </Stack>
        </Container>
      </Box>
    );
  }