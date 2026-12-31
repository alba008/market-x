// MAKUTANONI_VERIFIED_FRONTEND_AUTH_V1
import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { trackEvent } from "../analytics/ga"; // ✅ added

// MAKUTANONI_SHARED_AUTH_REDIRECT_V1
import { getNextPath } from "../auth/redirect";

export default function RegisterPage() {
  const { register, isAuthed } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const nextPath = useMemo(() => getNextPath(loc.search), [loc.search]);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const canSubmit =
    username.trim().length >= 3 &&
    email.trim().includes("@") &&
    !success &&
    !busy;

  async function onSubmit() {
    setErr("");
    setBusy(true);
    try {
      const message = await register(
        username.trim(),
        email.trim()
      );

      setSuccess(message);

      trackEvent("registration_requested", {
        method: "email",
      });

    } catch (e: any) {
      setErr(e?.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  // MAKUTANONI_AUTHENTICATED_REGISTER_REDIRECT_V1
  if (isAuthed) {
    return <Navigate to={nextPath || "/"} replace />;
  }

  return (
    <Box
      sx={{
        bgcolor: "#f7f7f7",
        minHeight: "100vh",
        color: "#171717",
      }}
    >
      <Container sx={{ py: { xs: 4, md: 7 } }}>
        <Box sx={{ maxWidth: 560, mx: "auto" }}>
          <Box sx={{ mb: 2.5, textAlign: "center" }}>
            <Typography variant="h4" sx={{ fontWeight: 950, color: "#171717" }}>
              Create your account
            </Typography>
           
          </Box>

          <Card
            sx={{
              bgcolor: "#ffffff",
              border: "1px solid #dedede",
              borderRadius: 3,
              boxShadow: "none",
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Stack spacing={2.25}>
                {success && (
                  <Alert severity="success">
                    {success}
                    <Button
                      fullWidth
                      onClick={() => nav("/verify-email")}
                      sx={{
                        mt: 1,
                        color: "#171717",
                        textTransform: "none"
                      }}
                    >
                      Resend verification email
                    </Button>
                  </Alert>
                )}
                {err ? (
                  <Alert
                    severity="error"
                    sx={{
                      bgcolor: "rgba(211, 47, 47, 0.14)",
                      border: "1px solid rgba(211, 47, 47, 0.25)",
                      color: "#171717",
                    }}
                  >
                    {err}
                  </Alert>
                ) : null}

                <TextField
                  label="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  fullWidth
                  sx={fieldSx}
                />
                <TextField
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  sx={fieldSx}
                />
                <Typography variant="body2" color="text.secondary">
                  We will send you a verification link.
                  You will create your password after confirming
                  your email address.
                </Typography>

                <Button
                  variant="contained"
                  size="large"
                  onClick={onSubmit}
                  disabled={!canSubmit}
                  sx={{
                    py: 1.2,
                    fontWeight: 950,
                    borderRadius: 2,
                    background:
                      "#171717",
                    color: "#ffffff",
                    boxShadow: "none",
                    "&:hover": {
                      background:
                        "#404040",
                    },
                  }}
                >
                  {success ? "Verification requested" : busy ? "Creating..." : "Create account"}
                </Button>

                <Divider sx={{ borderColor: "#dedede" }} />

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => nav(`/login?next=${encodeURIComponent(nextPath)}`)}
                    sx={{
                      borderRadius: 2,
                      py: 1.1,
                      textTransform: "none",
                      fontWeight: 900,
                      color: "#171717",
                      borderColor: "#d5d5d5",
                      "&:hover": {
                        borderColor: "#777777",
                      },
                    }}
                  >
                    I already have an account
                  </Button>

                  <Button
                    variant="text"
                    fullWidth
                    onClick={() => nav("/")}
                    sx={{
                      borderRadius: 2,
                      py: 1.1,
                      textTransform: "none",
                      fontWeight: 900,
                      color: "#555555",
                      "&:hover": { bgcolor: "rgba(255,255,255,0.05)" },
                    }}
                  >
                    Continue browsing
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}

const fieldSx = {
  "& .MuiInputBase-root": {
    bgcolor: "#ffffff",
    color: "#171717",
    borderRadius: 2,
  },
  "& .MuiInputLabel-root": { color: "#555555" },
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(0,0,0,.18)",
  },
  "&:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: "rgba(0,0,0,.25)",
  },
};
