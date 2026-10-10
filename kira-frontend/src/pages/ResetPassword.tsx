import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  TextField,
  Typography,
  LinearProgress,
  Alert,
  IconButton,
  InputAdornment,
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";

export default function ResetPasswordPage() {
  const { token } = useParams();
  const nav = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // 🔐 advanced strength
  const getStrength = () => {
    let score = 0;
    if (password.length > 7) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getStrength();
  const strengthLabel = ["Weak", "Fair", "Good", "Strong"][strength - 1] || "";

  const isMatch = password && confirm && password === confirm;

  const handleSubmit = async () => {
    setError("");

    const strongPassword =
    password.length >= 6 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);
  
  if (!strongPassword) {
    setError("Password must meet all requirements");
    return;
  }

    if (!isMatch) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("https://api.makutanoni.com/api/auth/reset-password/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed");

      setSuccess(true);

      // save tokens
      localStorage.setItem("access", data.access);
      localStorage.setItem("refresh", data.refresh);
      
      // redirect to dashboard
      setTimeout(() => {
        nav("/dashboard"); // or homepage
      }, 1500);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      bgcolor: "#f7f7f7",
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      px: 2,
    }}>
      <Container maxWidth="sm">

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card sx={{
          bgcolor: "#ffffff",
          border: "1px solid #dedede",
          borderRadius: 3,
          backdropFilter: "blur(10px)",
        }}>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={2}>

              <Typography variant="h5" sx={{ fontWeight: 900, color: "#171717" }}>
                Set new password
              </Typography>

              {success ? (
                <Alert severity="success">
                  Password reset successful. Redirecting...
                </Alert>
              ) : (
                <>
                  {error && <Alert severity="error">{error}</Alert>}

                  {/* PASSWORD */}
                  <TextField
                    label="New password"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    fullWidth
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShow(!show)}>
                            {show ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* STRENGTH */}
                  {password && (
                    <>
                      <LinearProgress
                        variant="determinate"
                        value={(strength / 4) * 100}
                        sx={{ height: 6, borderRadius: 5 }}
                      />
                      <Typography variant="caption">
                        Strength: {strengthLabel}
                      </Typography>
                    </>
                  )}

                  {/* CONFIRM */}
                  <TextField
                    label="Confirm password"
                    type={show ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    fullWidth
                    error={!!confirm && !isMatch}
                    helperText={
                      confirm && !isMatch ? "Passwords do not match" : ""
                    }
                  />

                  <Button
                    variant="contained"
                    disabled={loading}
                    onClick={handleSubmit}
                    sx={{
                      py: 1.2,
                      fontWeight: 900,
                      borderRadius: 2,
                      background: "#171717",
                      color: "#ffffff",
                      transition: "0.2s",
                      "&:hover": { transform: "scale(1.02)" },
                    }}
                  >
                    {loading ? "Resetting..." : "Reset Password"}
                  </Button>
                </>
              )}

              <Button
                onClick={() => nav("/login")}
                sx={{ color: "rgba(255,255,255,.7)", fontWeight: 700 }}
              >
                Back to login
              </Button>

            </Stack>
          </CardContent>
        </Card>
        </motion.div>
      </Container>
    </Box>
  );
}