import {
    Box,
    Button,
    Card,
    CardContent,
    Container,
    Stack,
    TextField,
    Typography,
    Alert,
  } from "@mui/material";
  import { useState } from "react";
  import { useNavigate } from "react-router-dom";
  
  export default function ForgotPasswordPage() {
    const nav = useNavigate();
  
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
  
    const handleSubmit = async () => {
      setError("");
  
      if (!email || !email.includes("@")) {
        setError("Enter a valid email");
        return;
      }
  
      setLoading(true);
  
      try {
        const res = await fetch(
          "https://api.makutanoni.com/api/auth/request-password-reset/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email }),
          }
        );
  
        const data = await res.json();
  
        if (!res.ok) throw new Error(data.error || "Something went wrong");
  
        setSent(true);
  
        // optional redirect after a few seconds
        setTimeout(() => {
          nav("/login");
        }, 4000);
  
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
  
    return (
      <Box sx={{ bgcolor: "#f7f7f7", minHeight: "100vh", color: "white" }}>
        <Container sx={{ py: 6 }}>
          <Box sx={{ maxWidth: 500, mx: "auto" }}>
            <Card sx={{
              bgcolor: "#ffffff",
              border: "1px solid #dedede",
              borderRadius: 3
            }}>
              <CardContent>
                <Stack spacing={2}>
  
                  <Typography variant="h5" sx={{ fontWeight: 900, color: "#171717" }}>
                    Forgot password
                  </Typography>
  
                  <Typography sx={{ opacity: 0.75 }}>
                    Enter your email and we’ll send you a reset link.
                  </Typography>
  
                  {sent && (
                    <Alert severity="info">
                      If an account exists for this email, you will receive a reset link shortly.
                    </Alert>
                  )}
  
                  {error && (
                    <Alert severity="error">
                      {error}
                    </Alert>
                  )}
  
                  <TextField
                    label="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    fullWidth
                    disabled={sent}
                  />
  
                  <Button
                    variant="contained"
                    disabled={loading || sent}
                    onClick={handleSubmit}
                    sx={{
                      py: 1.2,
                      fontWeight: 900,
                      borderRadius: 2,
                      background: "#171717",
                      color: "#ffffff",
                    }}
                  >
                    {loading ? "Sending..." : "Send reset link"}
                  </Button>
  
                  <Button
                    variant="text"
                    onClick={() => nav("/login")}
                    sx={{ color: "rgba(255,255,255,.7)" }}
                  >
                    Back to login
                  </Button>
  
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Container>
      </Box>
    );
  }