import {
  Box,
  Container,
  Typography,
  Stack,
  Divider,
  Link,
} from "@mui/material";

import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";

import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { businessContact } from "../config/businessContact";

import "@fontsource/dancing-script/700.css";

// MAKUTANONI_FOOTER_V2

const INK = "#171717";
const DIM = "#666666";
const BORDER = "#E5E5E5";

const linkStyle = {
  color: DIM,
  fontSize: 13,
  fontWeight: 400,
  lineHeight: 1.7,
  textDecoration: "none",
  transition: "color 150ms ease",
  "&:hover": {
    color: INK,
    textDecoration: "underline",
  },
};

const headingStyle = {
  color: INK,
  fontSize: 14,
  fontWeight: 650,
  mb: 1.75,
};

type FooterLink = {
  label: string;
  path: string;
};

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: FooterLink[];
}) {
  return (
    <Box>
      <Typography sx={headingStyle}>
        {title}
      </Typography>

      <Stack spacing={1.15}>
        {links.map((item) => (
          <Link
            key={item.path}
            component={RouterLink}
            to={item.path}
            underline="none"
            sx={linkStyle}
          >
            {item.label}
          </Link>
        ))}
      </Stack>
    </Box>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  const { isAuthed } = useAuth();

  const sellPath = isAuthed
    ? "/dealer/sell-studio"
    : "/login?next=%2Fdealer%2Fsell-studio";

  const exploreLinks: FooterLink[] = [
    { label: "Marketplace", path: "/marketplace" },
    { label: "Start selling", path: sellPath },
    { label: "Opportunities", path: "/opportunities" },
    { label: "Blog", path: "/blog" },
  ];

  const supportLinks: FooterLink[] = [
    { label: "Contact us", path: "/contact" },
    ...(isAuthed
      ? [
          {
            label: "My account",
            path: "/dashboard",
          },
        ]
      : [
          {
            label: "Sign in",
            path: "/login",
          },
          {
            label: "Create account",
            path: "/register",
          },
        ]),
  ];

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "#FFFFFF",
        color: INK,
        borderTop: `1px solid ${BORDER}`,
        boxShadow: "none",
        fontFamily: '"Inter Variable", sans-serif',
        display: { xs: "none", md: "block" },
      }}
    >
      <Container maxWidth="lg">

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              sm: "1fr 1fr",
              md: "1.5fr 0.85fr 0.85fr 1.3fr",
            },
            gap: { xs: 3, md: 4 },
            py: { xs: 4, md: 5 },
          }}
        >

          {/* BRAND */}

          <Box
            sx={{
              gridColumn: {
                xs: "1 / -1",
                md: "auto",
              },
            }}
          >
            <Link
              component={RouterLink}
              to="/"
              underline="none"
              sx={{
                color: INK,
                display: "inline-flex",
                alignItems: "baseline",
                gap: 1,
              }}
            >
              <Typography
                component="span"
                sx={{
                  fontFamily: '"Dancing Script", cursive',
                  fontSize: 34,
                  fontWeight: 700,
                  lineHeight: 1.2,
                }}
              >
                makutanoni
              </Typography>

              <Typography
                component="span"
                sx={{
                  fontSize: 9,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                }}
              >
                MARKETPLACE
              </Typography>
            </Link>

            <Typography
              sx={{
                mt: 2,
                color: DIM,
                fontSize: 13,
                lineHeight: 1.85,
                maxWidth: 280,
              }}
            >
              Discover opportunities. Connect with buyers
              and sellers across a modern marketplace.
            </Typography>
          </Box>

          {/* MARKETPLACE */}

          <FooterLinks
            title="Explore"
            links={exploreLinks}
          />

          {/* SUPPORT */}

          <FooterLinks
            title="Support"
            links={supportLinks}
          />

          {/* CONTACT */}

          <Box
            sx={{
              gridColumn: {
                xs: "1 / -1",
                md: "auto",
              },
            }}
          >
            <Typography sx={headingStyle}>
              Get in touch
            </Typography>

            <Stack spacing={1.5}>

              <Stack
                direction="row"
                alignItems="center"
                spacing={1.25}
              >
                <MailOutlineRoundedIcon
                  sx={{ fontSize: 17, color: DIM }}
                />

                <Link
                  href={businessContact.emailHref}
                  underline="none"
                  sx={{
                    ...linkStyle,
                    overflowWrap: "anywhere",
                  }}
                >
                  {businessContact.email}
                </Link>
              </Stack>

              <Stack
                direction="row"
                alignItems="center"
                spacing={1.25}
              >
                <PhoneOutlinedIcon
                  sx={{ fontSize: 17, color: DIM }}
                />

                <Link
                  href={businessContact.phoneHref}
                  underline="none"
                  sx={linkStyle}
                >
                  {businessContact.phoneDisplay}
                </Link>
              </Stack>

              <Stack
                direction="row"
                alignItems="flex-start"
                spacing={1.25}
              >
                <LocationOnOutlinedIcon
                  sx={{
                    fontSize: 17,
                    color: DIM,
                    mt: 0.2,
                  }}
                />

                <Typography
                  sx={{
                    color: DIM,
                    fontSize: 13,
                    lineHeight: 1.7,
                  }}
                >
                  {businessContact.location}
                </Typography>
              </Stack>

            </Stack>
          </Box>
        </Box>

        <Divider sx={{ borderColor: BORDER }} />

        {/* CORPORATE ATTRIBUTION */}

        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={1.5}
          sx={{ py: 2.5 }}
        >
          <Typography
            sx={{
              color: "#777777",
              fontSize: 11.5,
              lineHeight: 1.7,
            }}
          >
            © {year} Makutanoni. All rights reserved.
          </Typography>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={{ xs: 0.5, sm: 2 }}
          >
            <Typography
              sx={{ color: DIM, fontSize: 11.5 }}
            >
              A product of{" "}
              <Box
                component="span"
                sx={{ color: INK, fontWeight: 600 }}
              >
                The Watcher Enterprises
              </Box>
            </Typography>

            <Typography
              sx={{ color: DIM, fontSize: 11.5 }}
            >
              Powered by{" "}
              <Link
                href="https://blsuntech.com"
                target="_blank"
                rel="noopener noreferrer"
                underline="hover"
                sx={{
                  color: INK,
                  fontWeight: 600,
                }}
              >
                BlsunTech Dynamics
              </Link>
            </Typography>
          </Stack>
        </Stack>

      </Container>
    </Box>
  );
}
