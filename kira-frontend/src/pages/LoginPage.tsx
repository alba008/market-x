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
import { useAuth } from "../contexts/AuthContext";
// MAKUTANONI_SHARED_AUTH_REDIRECT_V1
import { getNextPath } from "../auth/redirect";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Link as RouterLink } from "react-router-dom";


export default function LoginPage() {
  const { login, isAuthed } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  const nextPath = useMemo(() => getNextPath(loc.search), [loc.search]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Optional dev autofill:
  // useEffect(() => { setEmail("albert"); setPassword("test12345"); }, []);

  async function onSubmit() {
    setErr("");
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      setErr(e?.message || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = email.trim().includes("@") && password.length > 0 && !busy;

  // MAKUTANONI_AUTHENTICATED_LOGIN_REDIRECT_V1
  if (isAuthed) {
    return <Navigate to={nextPath || "/"} replace />;
  }

  return (
    <Box sx={{ bgcolor: "#f7f7f7", minHeight: "100vh", color: "#171717" }}>
      <Container sx={{ py: { xs: 4, md: 7 } }}>
        <Box sx={{ maxWidth: 560, mx: "auto" }}>
          <Box sx={{ mb: 2.5, textAlign: "center" }}>
            <Typography
              variant="h4"
              sx={{ fontWeight: 950, color: "#171717", letterSpacing: 0.2 }}
            >
              Welcome back
            </Typography>
           
          </Box>

          <Card
            sx={{
              bgcolor: "#ffffff",
              border: "1px solid #dedede",
              borderRadius: 3,
              boxShadow: "none",
              overflow: "hidden",
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Stack spacing={2.25}>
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
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  fullWidth
                  sx={fieldSx}
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  fullWidth
                  sx={fieldSx}
                />
                <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  component={RouterLink}
                  to="/forgot-password"
                  variant="text"
                  sx={{
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    color: "#171717",
                    px: 0,
                    minWidth: "auto",
                  }}
                >
                  Forgot password?
                </Button>
              </Box>
                <Button
                  variant="contained"
                  size="large"
                  onClick={onSubmit}
                  disabled={!canSubmit}
                  sx={{
                    py: 1.2,
                    fontWeight: 950,
                    borderRadius: 2,
                    background: "#171717",
                    color: "#ffffff",
                    boxShadow: "none",
                    "&:hover": { background: "#404040" },
                  }}
                >
                  {busy ? "Signing in..." : "Sign in"}
                </Button>

                <Button
                  component={RouterLink}
                  to="/verify-email"
                  sx={{ color: "#171717", textTransform: "none" }}
                >
                  Need to verify your email?
                </Button>

                <Divider sx={{ borderColor: "#dedede" }} />

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => nav(`/register?next=${encodeURIComponent(nextPath)}`)}
                    sx={{
                      borderRadius: 2,
                      py: 1.1,
                      textTransform: "none",
                      fontWeight: 900,
                      color: "#171717",
                      borderColor: "#d5d5d5",
                      "&:hover": { borderColor: "#777777" },
                    }}
                  >
                    Create account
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

          <Typography variant="body2" sx={{ textAlign: "center", opacity: 0.6, mt: 2 }}>
            By signing in, you agree to marketplace terms.
          </Typography>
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
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(0,0,0,.18)" },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(0,0,0,.25)" },
};
