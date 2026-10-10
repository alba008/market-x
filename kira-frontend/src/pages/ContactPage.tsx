import {
    Box,
    Container,
    Typography,
    Card,
    CardContent,
    TextField,
    Button,
    Stack,
    Divider,
    Chip,
  } from "@mui/material";
  import Grid from "@mui/material/Grid";
  import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
  import PhoneRoundedIcon from "@mui/icons-material/PhoneRounded";
  import LocationOnRoundedIcon from "@mui/icons-material/LocationOnRounded";
  import SendRoundedIcon from "@mui/icons-material/SendRounded";
  import BusinessCenterRoundedIcon from "@mui/icons-material/BusinessCenterRounded";
  import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
  import { Link } from "react-router-dom";
  
  export default function ContactPage() {
    return (
      <Box
        sx={{
          bgcolor: "#f8fafc",
          color: "#020617",
          minHeight: "100vh",
        }}
      >
        {/* HERO */}
        <Box
          sx={{
            bgcolor: "#020617",
            color: "#ffffff",
            py: { xs: 6, md: 9 },
            borderBottomLeftRadius: { xs: 28, md: 56 },
            borderBottomRightRadius: { xs: 28, md: 56 },
          }}
        >
          <Container maxWidth="lg">
            <Chip
              label="Makutanoni Platform"
              sx={{
                bgcolor: "rgba(255,255,255,0.14)",
                color: "#ffffff",
                fontWeight: 800,
                mb: 2,
              }}
            />
  
            <Typography
              variant="h2"
              sx={{
                color: "#ffffff",
                fontWeight: 950,
                maxWidth: 850,
                fontSize: { xs: "2.2rem", md: "4rem" },
                lineHeight: 1.05,
                mb: 2,
              }}
            >
              Contact Makutanoni
            </Typography>
  
            <Typography
              sx={{
                color: "#e2e8f0",
                maxWidth: 780,
                fontSize: { xs: "1rem", md: "1.15rem" },
                lineHeight: 1.8,
              }}
            >
              Makutanoni is a modern marketplace platform built for anyone looking
              to buy, sell, list, discover, and connect. For now, our main focus is
              supporting growth and digital commerce across Tanzania.
            </Typography>
          </Container>
        </Box>
  
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
          <Grid container spacing={3}>
            {/* CONTACT INFO */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Card sx={cardStyle}>
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Typography variant="h4" sx={titleStyle}>
                    BlsunTech
                  </Typography>
  
                  <Typography sx={bodyStyle}>
                    Results-driven engineering for modern companies. We ship
                    secure, scalable products — from MVP to production — across
                    the US & Africa.
                  </Typography>
  
                  <Divider sx={{ my: 3, borderColor: "#e5e7eb" }} />
  
                  <Typography variant="h6" sx={sectionTitleStyle}>
                    Contact
                  </Typography>
  
                  <Stack spacing={2.5}>
                    <InfoRow
                      icon={<EmailRoundedIcon />}
                      label="Email"
                      value="lilian@blsuntechdynamics.com"
                    />
  
                    <InfoRow
                      icon={<PhoneRoundedIcon />}
                      label="Phone"
                      value="+1 720-281-0748"
                    />
  
                    <InfoRow
                      icon={<LocationOnRoundedIcon />}
                      label="Location"
                      value="New Jersey, USA"
                    />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
  
            {/* FORM */}
            <Grid size={{ xs: 12, md: 7 }}>
              <Card sx={cardStyle}>
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Typography variant="h4" sx={titleStyle}>
                    Send us a message
                  </Typography>
  
                  <Typography sx={{ ...bodyStyle, mb: 3 }}>
                    Questions about listings, partnerships, support, or platform
                    services? Send your message below.
                  </Typography>
  
                  <Box component="form">
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth
                          label="Full Name"
                          sx={fieldStyle}
                        />
                      </Grid>
  
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth
                          label="Email Address"
                          type="email"
                          sx={fieldStyle}
                        />
                      </Grid>
  
                      <Grid size={{ xs: 12 }}>
                        <TextField fullWidth label="Subject" sx={fieldStyle} />
                      </Grid>
  
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          fullWidth
                          label="Message"
                          multiline
                          rows={6}
                          sx={fieldStyle}
                        />
                      </Grid>
  
                      <Grid size={{ xs: 12 }}>
                        <Button
                          variant="contained"
                          size="large"
                          endIcon={<SendRoundedIcon />}
                          sx={{
                            mt: 1,
                            bgcolor: "#020617",
                            color: "#ffffff",
                            fontWeight: 900,
                            borderRadius: 3,
                            px: 4,
                            py: 1.35,
                            textTransform: "none",
                            boxShadow: "none",
                            "&:hover": {
                              bgcolor: "#111827",
                              boxShadow: "none",
                            },
                          }}
                        >
                          Send Message
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
  
            {/* SERVICES */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={cardStyle}>
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" mb={2}>
                    <BusinessCenterRoundedIcon sx={{ color: "#020617" }} />
                    <Typography variant="h5" sx={sectionTitleStyle}>
                      Our Services
                    </Typography>
                  </Stack>
  
                  <Stack spacing={1.2}>
                    {[
                      "Marketplace platform development",
                      "MVP design and production launch",
                      "Secure web and mobile applications",
                      "Cloud deployment and scaling",
                      "Business automation and digital systems",
                    ].map((service) => (
                      <Typography key={service} sx={listTextStyle}>
                        • {service}
                      </Typography>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
  
            {/* QUICK LINKS */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={cardStyle}>
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" mb={2}>
                    <LinkRoundedIcon sx={{ color: "#020617" }} />
                    <Typography variant="h5" sx={sectionTitleStyle}>
                      Quick Links
                    </Typography>
                  </Stack>
  
                  <Stack spacing={1.5}>
                    <Button
                        component="a"
                        href="https://blsuntechdynamics.com/#projects"
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={linkBtn}
                    >
                        Projects
                    </Button>

                    <Button
                        component="a"
                        href="https://blsuntechdynamics.com/#services"
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={linkBtn}
                        >
                        Services
                        </Button>

                    <Button component={Link} to="/admin" sx={linkBtn}>
                        Admin
                    </Button>
                    </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>
    );
  }
  
  function InfoRow({
    icon,
    label,
    value,
  }: {
    icon: React.ReactNode;
    label: string;
    value: string;
  }) {
    return (
      <Stack direction="row" spacing={2} alignItems="center">
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: "14px",
            bgcolor: "#f1f5f9",
            color: "#020617",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
  
        <Box>
          <Typography sx={{ color: "#020617", fontWeight: 900 }}>
            {label}
          </Typography>
          <Typography sx={{ color: "#334155", fontWeight: 600 }}>
            {value}
          </Typography>
        </Box>
      </Stack>
    );
  }
  
  const cardStyle = {
    bgcolor: "#ffffff",
    color: "#020617",
    borderRadius: 5,
    border: "1px solid #e5e7eb",
    boxShadow: "0 18px 40px rgba(15, 23, 42, 0.08)",
    height: "100%",
  };
  
  const titleStyle = {
    color: "#020617",
    fontWeight: 950,
    mb: 1,
  };
  
  const sectionTitleStyle = {
    color: "#020617",
    fontWeight: 950,
  };
  
  const bodyStyle = {
    color: "#334155",
    lineHeight: 1.8,
    fontWeight: 500,
  };
  
  const listTextStyle = {
    color: "#334155",
    fontWeight: 600,
  };
  
  const fieldStyle = {
    "& .MuiInputLabel-root": {
      color: "#475569",
      fontWeight: 600,
    },
    "& .MuiInputLabel-root.Mui-focused": {
      color: "#020617",
    },
    "& .MuiOutlinedInput-root": {
      bgcolor: "#ffffff",
      color: "#020617",
      borderRadius: 3,
      "& fieldset": {
        borderColor: "#cbd5e1",
      },
      "&:hover fieldset": {
        borderColor: "#64748b",
      },
      "&.Mui-focused fieldset": {
        borderColor: "#020617",
        borderWidth: 2,
      },
    },
    "& .MuiInputBase-input": {
      color: "#020617",
      fontWeight: 600,
    },
    "& textarea": {
      color: "#020617",
      fontWeight: 600,
    },
  };
  
  const linkBtn = {
    justifyContent: "flex-start",
    color: "#020617",
    bgcolor: "#f1f5f9",
    fontWeight: 900,
    borderRadius: 3,
    px: 2,
    py: 1.2,
    textTransform: "none",
    "&:hover": {
      bgcolor: "#e2e8f0",
    },
  };