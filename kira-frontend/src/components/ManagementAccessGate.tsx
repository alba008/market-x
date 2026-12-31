// MAKUTANONI_MANAGEMENT_ACCESS_GATE_V1

import type { ReactNode } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useManagementAccess } from "../management/useManagementAccess";

export default function ManagementAccessGate({
  children,
}: {
  children: ReactNode;
}) {
  const { isManagement, loading } = useManagementAccess();

  if (loading) {
    return (
      <Stack alignItems="center" spacing={2} sx={{ py: 10 }}>
        <CircularProgress size={28} />
        <Typography color="text.secondary">
          Verifying management access...
        </Typography>
      </Stack>
    );
  }

  if (!isManagement) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Stack spacing={3}>
          <Alert severity="warning">
            Management access is restricted to authorized personnel.
          </Alert>
          <Button
            component={RouterLink}
            to="/dashboard"
            variant="outlined"
          >
            Return to dashboard
          </Button>
        </Stack>
      </Container>
    );
  }

  return <>{children}</>;
}
