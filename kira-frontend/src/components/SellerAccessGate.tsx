import type { ReactNode } from "react";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "urql";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { useAuth } from "../contexts/AuthContext";
import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";

const SELLER_ACCESS_QUERY = `
  query SellerAccess {
    myDealerProfile {
      id
    }
  }
`;

export default function SellerAccessGate({
  children,
}: {
  children: ReactNode;
}) {
  const { isAuthed } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [{ data, fetching, error }, retry] = useQuery({
    query: SELLER_ACCESS_QUERY,
    pause: !isAuthed,
    requestPolicy: "network-only",
  });

  if (!isAuthed) {
    return (
      <Navigate
        to={"/login?next=" + encodeURIComponent(
          location.pathname + location.search + location.hash
        )}
        replace
      />
    );
  }

  if (fetching) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 10 }}>
        <CircularProgress size={28} />
        <Typography color="text.secondary">
          Preparing your seller workspace...
        </Typography>
      </Stack>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Stack spacing={2}>
          <Alert severity="error">
            {friendlyGraphQLErrorMessage(error.message)}
          </Alert>
          <Button onClick={() => retry({
            requestPolicy: "network-only",
          })}>
            Try again
          </Button>
        </Stack>
      </Container>
    );
  }

  if (data?.myDealerProfile?.id) {
    return <>{children}</>;
  }

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
      <Box sx={{
        bgcolor: "#fff",
        border: "1px solid #E4E4E4",
        borderRadius: "0.1px",
        p: { xs: 3, md: 5 },
      }}>
        <Stack spacing={2.5} alignItems="center">
          <StorefrontOutlinedIcon sx={{
            fontSize: 48,
            color: "#96723C",
          }} />

          <Typography sx={{
            fontSize: 27,
            fontWeight: 700,
            textAlign: "center",
          }}>
            Start selling on Makutanoni
          </Typography>

          <Typography color="text.secondary" textAlign="center">
            Create your seller profile, list your products
            and connect with potential buyers.
          </Typography>

          <Button
            fullWidth
            variant="contained"
            disableElevation
            onClick={() => navigate("/dealer/onboarding")}
            sx={{
              bgcolor: "#171717",
              color: "#fff",
              borderRadius: "0.1px",
              py: 1.5,
            }}
          >
            Complete seller profile
          </Button>

          <Button onClick={() => navigate("/")}>
            Continue browsing
          </Button>
        </Stack>
      </Box>
    </Container>
  );
}
