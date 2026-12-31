import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";
import { useEffect, useMemo, useState } from "react";
import { useMutation } from "urql";
import {
  Alert,
  Box,
  Button,
  Drawer,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { CREATE_INQUIRY_MUTATION } from "../graphql/inquiries";

type Props = {
  open: boolean;
  onClose: () => void;

  listingId: string;
  listingTitle?: string;

  dealerPhone?: string | null;
  dealerWhatsApp?: string | null;

  /**
   * Optional: pass logged-in user info from your app state if you have it.
   * If not provided, the drawer will ask the user for name/email/phone.
   */
  currentUser?: { username?: string | null; email?: string | null } | null;
};

function normalizeWhatsApp(raw: string) {
  return raw.replace(/[^\d]/g, "");
}

function isEmail(v: string) {
  const s = v.trim();
  if (!s) return false;
  // simple safe check
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export default function InquiryDrawer({
  open,
  onClose,
  listingId,
  listingTitle,
  dealerPhone,
  dealerWhatsApp,
  currentUser,
}: Props) {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  // Required by backend input
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [{ fetching, error }, sendInquiry] = useMutation(CREATE_INQUIRY_MUTATION);

  // Prefill on open
  useEffect(() => {
    if (!open) return;

    setSent(false);

    // message default
    setMessage((prev) => prev || `Hi, is "${listingTitle || "this listing"}" still available?`);

    // prefill from current user (if available)
    const uName = (currentUser?.username || "").trim();
    const uEmail = (currentUser?.email || "").trim();

    setName((prev) => prev || uName);
    setEmail((prev) => prev || uEmail);

    // keep phone as manual entry (usually not known)
  }, [open, listingTitle, currentUser]);

  const needsContactFields = useMemo(() => {
    // if we don't have all required contact fields prefilled, we need them
    return !(name.trim() && phone.trim() && email.trim());
  }, [name, phone, email]);

  const canSend = useMemo(() => {
    if (!listingId) return false;
    if (fetching) return false;

    const msgOk = message.trim().length >= 3;
    const nameOk = name.trim().length >= 2;
    const phoneOk = phone.trim().length >= 6;
    const emailOk = isEmail(email);

    return msgOk && nameOk && phoneOk && emailOk;
  }, [listingId, fetching, message, name, phone, email]);

  async function onSend() {
    if (!canSend) return;

    const res = await sendInquiry({
      listingId,
      input: {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        message: message.trim(),
        source: "WEB", // ✅ required by backend schema
      },
    });

    if (!res.error) {
      setSent(true);
    }
  }

  const waDigits = dealerWhatsApp ? normalizeWhatsApp(dealerWhatsApp) : "";

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: "100vw", sm: 420 },
          bgcolor: "#0e0f12",
          color: "rgba(255,255,255,.92)",
          borderLeft: "1px solid rgba(245,222,179,.18)",
        },
      }}
    >
      <Box sx={{ p: 2.25, borderBottom: "1px solid rgba(255,255,255,.08)" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography sx={{ fontWeight: 950, color: "#f5deb3" }}>Message seller</Typography>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              Ask about availability, condition, location, price…
            </Typography>
          </Box>
          <IconButton onClick={onClose} sx={{ color: "rgba(255,255,255,.85)" }}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </Box>

      <Box sx={{ p: 2.25 }}>
        {sent ? (
          <Alert
            severity="success"
            sx={{
              mb: 2,
              bgcolor: "rgba(46, 125, 50, 0.15)",
              border: "1px solid rgba(46, 125, 50, 0.35)",
              color: "rgba(255,255,255,.92)",
            }}
          >
            Sent ✅ The dealer will see your inquiry in their inbox.
          </Alert>
        ) : null}

        {error ? (
          <Alert
            severity="error"
            sx={{
              mb: 2,
              bgcolor: "rgba(211,47,47,0.12)",
              border: "1px solid rgba(211,47,47,0.3)",
              color: "rgba(255,255,255,.92)",
            }}
          >
            {friendlyGraphQLErrorMessage(error.message)}
          </Alert>
        ) : null}

        {/* Contact fields (required by backend) */}
        <Stack spacing={1.25} sx={{ mb: 1.5 }}>
          <TextField
            label="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            sx={{
              "& .MuiInputBase-root": {
                bgcolor: "rgba(255,255,255,0.03)",
                color: "rgba(255,255,255,.92)",
                borderRadius: 2,
              },
              "& .MuiInputLabel-root": { color: "rgba(245,222,179,.85)" },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.22)" },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.35)" },
            }}
          />

          <TextField
            label="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+255..."
            fullWidth
            sx={{
              "& .MuiInputBase-root": {
                bgcolor: "rgba(255,255,255,0.03)",
                color: "rgba(255,255,255,.92)",
                borderRadius: 2,
              },
              "& .MuiInputLabel-root": { color: "rgba(245,222,179,.85)" },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.22)" },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.35)" },
            }}
          />

          <TextField
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
            sx={{
              "& .MuiInputBase-root": {
                bgcolor: "rgba(255,255,255,0.03)",
                color: "rgba(255,255,255,.92)",
                borderRadius: 2,
              },
              "& .MuiInputLabel-root": { color: "rgba(245,222,179,.85)" },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.22)" },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.35)" },
            }}
          />

          {needsContactFields ? (
            <Typography variant="body2" sx={{ opacity: 0.65 }}>
              Required: name, phone, and email (so the dealer can respond).
            </Typography>
          ) : null}
        </Stack>

        {/* Message */}
        <TextField
          label="Your message"
          multiline
          minRows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          fullWidth
          sx={{
            "& .MuiInputBase-root": {
              bgcolor: "rgba(255,255,255,0.03)",
              color: "rgba(255,255,255,.92)",
              borderRadius: 2,
            },
            "& .MuiInputLabel-root": { color: "rgba(245,222,179,.85)" },
            "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.22)" },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(245,222,179,.35)" },
          }}
        />

        <Stack spacing={1.25} sx={{ mt: 2 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<SendRoundedIcon />}
            disabled={!canSend}
            onClick={onSend}
            sx={{
              fontWeight: 950,
              background: "linear-gradient(90deg, #f5deb3, #caa46c, #f5deb3)",
              color: "#121212",
              "&:hover": { background: "linear-gradient(90deg, #caa46c, #f5deb3, #caa46c)" },
            }}
          >
            {fetching ? "Sending..." : "Send inquiry"}
          </Button>

          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              fullWidth
              disabled={!dealerPhone}
              onClick={() => dealerPhone && (window.location.href = `tel:${dealerPhone}`)}
              sx={{ fontWeight: 900, color: "#f5deb3", borderColor: "rgba(245,222,179,.35)" }}
            >
              Call
            </Button>

            <Button
              variant="outlined"
              fullWidth
              disabled={!waDigits}
              startIcon={<WhatsAppIcon />}
              onClick={() => waDigits && window.open(`https://wa.me/${waDigits}`, "_blank")}
              sx={{ fontWeight: 900, color: "#f5deb3", borderColor: "rgba(245,222,179,.35)" }}
            >
              WhatsApp
            </Button>
          </Stack>
        </Stack>

        <Typography variant="body2" sx={{ opacity: 0.65, mt: 2 }}>
          Tip: include your city and best time to talk.
        </Typography>
      </Box>
    </Drawer>
  );
}
