import { Container, Card, CardContent, Stack, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function DealerNotificationsPage() {
  const navigate = useNavigate();

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: -0.6 }}>
          Notifications
        </Typography>
        <Button
          variant="outlined"
          onClick={() => navigate("/dealer/dashboard")}
          sx={{ textTransform: "none", fontWeight: 900, borderRadius: 2.5 }}
        >
          Back
        </Button>
      </Stack>

      <Card elevation={0} sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 3 }}>
          <Typography sx={{ fontWeight: 950 }}>No notifications yet</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            When a new lead comes in, you’ll see it here (and as a badge in the header).
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
}
