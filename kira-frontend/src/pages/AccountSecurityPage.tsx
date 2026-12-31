// MAKUTANONI_ACCOUNT_SECURITY_PAGE_V1

import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Link as RouterLink } from "react-router-dom";

import { accountRequest } from "../auth/accountApi";
import { clearTokens } from "../auth/tokens";
import { trackEvent } from "../analytics/ga";

type Props = {
  mode: "verify" | "reset";
};

type AccountTokenWindow = Window & {
  __makutanoniAccountToken?: string;
};

function readToken(): string {
  return (window as AccountTokenWindow)
    .__makutanoniAccountToken || "";
}

export default function AccountSecurityPage({
  mode,
}: Props) {

  const [token, setToken] = useState(readToken);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [completed, setCompleted] = useState(false);

  const verifying = mode === "verify";

  useEffect(() => {
    delete (window as AccountTokenWindow)
      .__makutanoniAccountToken;
  }, []);

  async function submit() {
    if (busy) return;

    setError("");
    setSuccess("");

    if (token) {
      if (
        password.length < (verifying ? 1 : 8) ||
        password.length > 128
      ) {
        setError(
          verifying
            ? "Enter your account password."
            : "Use between 8 and 128 characters."
        );
        return;
      }

      if (password !== confirm) {
        setError("Passwords do not match.");
        return;
      }
    } else if (!email.trim().includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);

    try {
      if (token) {
        const result = await accountRequest(
          verifying ? "verify-email" : "reset-password",
          { token, password }
        );

        if (verifying && result?.verified !== true) {
          throw new Error(
            "Email verification could not be confirmed."
          );
        }

        clearTokens();

        setCompleted(true);
        setToken("");
        setPassword("");
        setConfirm("");

        setSuccess(
          verifying
            ? "Your email is verified. You can now sign in."
            : "Your password has been updated. Please sign in."
        );

        if (verifying) {
          trackEvent("email_verified", { method: "email" });
        }

      } else {
        await accountRequest(
          verifying
            ? "resend-verification"
            : "request-password-reset",
          { email: email.trim().toLowerCase() }
        );

        setSuccess(
          "If your account is eligible, an email will arrive shortly."
        );
      }

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete your request."
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{
      bgcolor: "#f7f7f7",
      minHeight: "85vh",
      color: "#171717",
    }}>
      <Container maxWidth="sm" sx={{
        py: { xs: 5, md: 8 }
      }}>
        <Stack spacing={3}>

          <Box textAlign="center">
            <Typography variant="h4" fontWeight={900}>
              {verifying
                ? "Verify your email"
                : "Reset your password"}
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              {token
                ? verifying
                  ? "Existing users: enter your current password. New users: choose a secure password."
                  : "Choose a secure password for your account."
                : "Enter your account email to request a secure link."}
            </Typography>
          </Box>

          <Card variant="outlined" sx={{
            borderRadius: 3,
            bgcolor: "#ffffff",
          }}>
            <CardContent sx={{ p: 3 }}>
              <Stack spacing={2.25}>

                {error && (
                  <Alert severity="error">{error}</Alert>
                )}

                {success && (
                  <Alert severity="success">{success}</Alert>
                )}

                {!completed && (
                  <>

                    {token ? (
                      <>
                        <TextField
                          label={verifying ? "Account password" : "New password"}
                          type="password"
                          autoComplete="new-password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          helperText={
                            verifying
                              ? "Existing password, or at least 8 characters for new accounts"
                              : "Minimum 8 characters"
                          }
                          disabled={busy}
                          fullWidth
                        />

                        <TextField
                          label="Confirm password"
                          type="password"
                          autoComplete="new-password"
                          value={confirm}
                          onChange={e => setConfirm(e.target.value)}
                          disabled={busy}
                          fullWidth
                        />
                      </>
                    ) : (
                      <TextField
                        label="Email address"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        disabled={busy}
                        fullWidth
                      />
                    )}

                    <Button
                      variant="contained"
                      size="large"
                      disabled={busy}
                      onClick={submit}
                      sx={{
                        bgcolor: "#171717",
                        color: "#ffffff",
                        py: 1.3,
                        fontWeight: 800,
                        borderRadius: 2,
                        textTransform: "none",
                        boxShadow: "none",
                        "&:hover": { bgcolor: "#404040" },
                      }}
                    >
                      {busy
                        ? "Please wait..."
                        : token
                          ? verifying
                            ? "Verify and activate account"
                            : "Update password"
                          : verifying
                            ? "Send verification email"
                            : "Send password reset email"}
                    </Button>

                    {token && (
                      <Button
                        disabled={busy}
                        onClick={() => {
                          setToken("");
                          setPassword("");
                          setConfirm("");
                          setError("");
                        }}
                        sx={{
                          color: "#555555",
                          textTransform: "none",
                        }}
                      >
                        Request a new link
                      </Button>
                    )}
                  </>
                )}

                <Button
                  component={RouterLink}
                  to="/login"
                  sx={{
                    color: "#171717",
                    fontWeight: 700,
                    textTransform: "none",
                  }}
                >
                  {completed ? "Sign in" : "Back to login"}
                </Button>

              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
