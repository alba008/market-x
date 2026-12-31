import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Stack,
  Divider,
  Link,
  MenuItem,
  Alert,
} from "@mui/material";

import Grid from "@mui/material/Grid";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import HandshakeOutlinedIcon from "@mui/icons-material/HandshakeOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

import type { ReactNode } from "react";
import { businessContact } from "../config/businessContact";

// MAKUTANONI_COMMERCIAL_CONTACT_V1

const INK = "#171717";
const MUTED = "#666666";
const BORDER = "#E4E4E4";

const panelStyle = {
  bgcolor: "#FFFFFF",
  border: `1px solid ${BORDER}`,
  borderRadius: "12px",
  p: { xs: 2.5, md: 4 },
  height: "100%",
  boxSizing: "border-box",
};

const fieldStyle = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    bgcolor: "#FFFFFF",
  },
};

const enquiryTypes = [
  "Marketplace support",
  "Selling and listings",
  "Business partnerships",
  "Mining and commercial opportunities",
  "Trust and safety",
  "General enquiry",
];

const supportAreas = [
  {
    icon: <StorefrontOutlinedIcon />,
    title: "Marketplace support",
    description:
      "Assistance with accounts, listings, buying and selling on Makutanoni.",
  },
  {
    icon: <HandshakeOutlinedIcon />,
    title: "Business partnerships",
    description:
      "Explore commercial opportunities, partnerships and business collaboration.",
  },
  {
    icon: <ShieldOutlinedIcon />,
    title: "Trust & safety",
    description:
      "Report suspicious listings, account concerns or inappropriate activity.",
  },
];

export default function ContactPage() {
  return (
    <Box sx={{ bgcolor: "#F7F7F7", color: INK }}>

      {/* COMMERCIAL HERO */}

      <Box
        sx={{
          bgcolor: "#FFFFFF",
          borderBottom: `1px solid ${BORDER}`,
          py: { xs: 4, md: 7 },
        }}
      >
        <Container maxWidth="lg">

          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.14em",
              color: MUTED,
              mb: 1.5,
            }}
          >
            CONTACT MAKUTANONI
          </Typography>

          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 32, sm: 42, md: 54 },
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.12,
              mb: 2,
            }}
          >
            Let's talk business.
          </Typography>

          <Typography
            sx={{
              color: MUTED,
              fontSize: { xs: 14, md: 16 },
              lineHeight: 1.8,
              maxWidth: 640,
            }}
          >
            Whether you are buying, selling or exploring
            a business partnership, we are here to help
            you make the right connections.
          </Typography>

        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>

        <Grid container spacing={{ xs: 2, md: 3 }}>

          {/* CONTACT INFORMATION */}

          <Grid size={{ xs: 12, md: 5 }}>

            <Box sx={panelStyle}>

              <Typography
                component="h2"
                sx={{ fontSize: 23, fontWeight: 650, mb: 1 }}
              >
                Get in touch
              </Typography>

              <Typography
                sx={{ color: MUTED, fontSize: 14, mb: 3 }}
              >
                Connect directly with our team.
              </Typography>

              <Stack spacing={2.5} divider={<Divider />}>

                <ContactRow
                  icon={<MailOutlineRoundedIcon />}
                  label="Email us"
                  value={businessContact.email}
                  href={businessContact.emailHref}
                />

                <ContactRow
                  icon={<PhoneOutlinedIcon />}
                  label="Call us"
                  value={businessContact.phoneDisplay}
                  href={businessContact.phoneHref}
                />

                <ContactRow
                  icon={<LocationOnOutlinedIcon />}
                  label="Our location"
                  value={businessContact.location}
                />

              </Stack>

              <Box
                sx={{
                  mt: 4,
                  p: 2.5,
                  bgcolor: "#F5F5F5",
                  borderRadius: "10px",
                }}
              >
                <Typography
                  sx={{ fontSize: 14, fontWeight: 650 }}
                >
                  {businessContact.owner}
                </Typography>

                <Typography
                  sx={{ color: MUTED, fontSize: 12, mt: 0.5 }}
                >
                  Platform ownership & operations
                </Typography>

                <Divider sx={{ my: 1.5 }} />

                <Typography sx={{ color: MUTED, fontSize: 12 }}>
                  Powered by {businessContact.technologyProvider}
                </Typography>

              </Box>

            </Box>

          </Grid>

          {/* ENQUIRY INTERFACE */}

          <Grid size={{ xs: 12, md: 7 }}>

            <Box sx={panelStyle}>

              <Typography
                component="h2"
                sx={{ fontSize: 23, fontWeight: 650, mb: 1 }}
              >
                Send us a message
              </Typography>

              <Typography
                sx={{
                  color: MUTED,
                  fontSize: 14,
                  lineHeight: 1.7,
                  mb: 3,
                }}
              >
                Tell us how we can help with your marketplace
                or business enquiry.
              </Typography>

              <Box
                component="form"
                onSubmit={(event) => event.preventDefault()}
              >

                <Grid container spacing={2}>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      required
                      disabled
                      name="name"
                      label="Full name"
                      autoComplete="name"
                      sx={fieldStyle}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      required
                      disabled
                      name="email"
                      type="email"
                      label="Email address"
                      autoComplete="email"
                      sx={fieldStyle}
                    />
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      fullWidth
                      select
                      required
                      disabled
                      name="category"
                      label="How can we help?"
                      defaultValue=""
                      sx={fieldStyle}
                    >
                      {enquiryTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      fullWidth
                      required
                      disabled
                      name="subject"
                      label="Subject"
                      sx={fieldStyle}
                    />
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      fullWidth
                      required
                      disabled
                      name="message"
                      label="Message"
                      multiline
                      minRows={5}
                      sx={fieldStyle}
                    />
                  </Grid>

                  <Grid size={12}>

                    <Button
                      type="submit"
                      variant="contained"
                      disabled
                      endIcon={<ArrowForwardRoundedIcon />}
                      sx={{
                        borderRadius: "10px",
                        px: 3,
                        py: 1.3,
                        textTransform: "none",
                        boxShadow: "none",
                      }}
                    >
                      Send message
                    </Button>

                  </Grid>

                </Grid>

              </Box>

              <Alert
                severity="info"
                sx={{ mt: 2, borderRadius: "10px" }}
              >
                Online enquiries are being upgraded.
                Please contact us directly by phone or email.
              </Alert>

            </Box>

          </Grid>

        </Grid>

        {/* SUPPORT AREAS */}

        <Box sx={{ mt: { xs: 4, md: 6 } }}>

          <Typography
            component="h2"
            sx={{
              fontSize: { xs: 22, md: 26 },
              fontWeight: 650,
              mb: 2.5,
            }}
          >
            How can we help you?
          </Typography>

          <Grid container spacing={2}>

            {supportAreas.map((area) => (

              <Grid key={area.title} size={{ xs: 12, md: 4 }}>

                <Box sx={{ ...panelStyle, p: 2.5 }}>

                  <Box sx={{ color: INK, mb: 1.5 }}>
                    {area.icon}
                  </Box>

                  <Typography
                    component="h3"
                    sx={{ fontSize: 16, fontWeight: 650, mb: 1 }}
                  >
                    {area.title}
                  </Typography>

                  <Typography
                    sx={{
                      color: MUTED,
                      fontSize: 13,
                      lineHeight: 1.8,
                    }}
                  >
                    {area.description}
                  </Typography>

                </Box>

              </Grid>

            ))}

          </Grid>

        </Box>

      </Container>

    </Box>
  );
}

function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <Stack direction="row" spacing={2} alignItems="center">

      <Box
        sx={{
          width: 42,
          height: 42,
          flexShrink: 0,
          bgcolor: "#F5F5F5",
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: INK,
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>

        <Typography
          sx={{ fontSize: 13, fontWeight: 650, mb: 0.5 }}
        >
          {label}
        </Typography>

        {href ? (
          <Link
            href={href}
            underline="none"
            sx={{
              color: MUTED,
              fontSize: 14,
              overflowWrap: "anywhere",
              "&:hover": { color: INK },
            }}
          >
            {value}
          </Link>
        ) : (
          <Typography sx={{ color: MUTED, fontSize: 14 }}>
            {value}
          </Typography>
        )}

      </Box>

    </Stack>
  );
}
