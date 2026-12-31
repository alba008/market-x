// MAKUTANONI_SESSION_LIFECYCLE_V1

import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

import { useAuth } from "../contexts/AuthContext";

import {
  hasTokens,
  getSessionIdentity,
  getSessionStartedAt,
  getLastActivityAt,
  recordSessionActivity,
} from "../auth/tokens";

// MAKUTANONI_SESSION_DEV_TEST_V1

const SESSION_TEST_MODE =
  import.meta.env.DEV &&
  import.meta.env.VITE_SESSION_TEST_MODE === "true";

const IDLE_LIMIT = SESSION_TEST_MODE
  ? 60 * 1000
  : 30 * 60 * 1000;

const MAX_SESSION_LIMIT = SESSION_TEST_MODE
  ? 3 * 60 * 1000
  : 24 * 60 * 60 * 1000;

const WARNING_PERIOD = SESSION_TEST_MODE
  ? 20 * 1000
  : 2 * 60 * 1000;
const ACTIVITY_INTERVAL = 5000;

function getRemainingTime(): number {
  const started = getSessionStartedAt();
  const activity = getLastActivityAt();

  if (!started || !activity || activity < started) {
    return 0;
  }

  const now = Date.now();

  return Math.min(
    started + MAX_SESSION_LIMIT - now,
    activity + IDLE_LIMIT - now
  );
}

export default function SessionLifecycle({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthed, logout } = useAuth();

  const [remaining, setRemaining] = useState(
    () => hasTokens() ? getRemainingTime() : Infinity
  );

  const [terminating, setTerminating] = useState(false);

  useEffect(() => {
    if (!hasTokens()) return;

    const identity = getSessionIdentity();

    let stopped = false;
    let ending = false;

    function isCurrent() {
      return (
        !stopped &&
        hasTokens() &&
        getSessionIdentity() === identity
      );
    }

    function checkExpiration() {
      if (!isCurrent() || ending) return;

      const timeLeft = getRemainingTime();

      setRemaining(timeLeft);

      if (timeLeft <= 0) {
        ending = true;
        setTerminating(true);
        void logout();
      }
    }

    function handleActivity(event: Event) {
      if (!event.isTrusted) return;
      if (!isCurrent() || ending) return;

      const timeLeft = getRemainingTime();

      // Never revive an expired session.
      if (timeLeft <= 0) {
        checkExpiration();
        return;
      }

      // During the warning, require explicit confirmation.
      if (timeLeft <= WARNING_PERIOD) {
        checkExpiration();
        return;
      }

      if (
        Date.now() - getLastActivityAt() >= ACTIVITY_INTERVAL
      ) {
        recordSessionActivity(identity);
      }

      checkExpiration();
    }

    const activityEvents = [
      "pointerdown",
      "keydown",
      "touchstart",
      "wheel",
    ];

    for (const event of activityEvents) {
      window.addEventListener(event, handleActivity, {
        passive: true,
      });
    }

    window.addEventListener("focus", checkExpiration);
    window.addEventListener("pageshow", checkExpiration);
    window.addEventListener("storage", checkExpiration);

    document.addEventListener(
      "visibilitychange",
      checkExpiration
    );

    const timer = window.setInterval(
      checkExpiration,
      1000
    );

    checkExpiration();

    return () => {
      stopped = true;

      window.clearInterval(timer);

      for (const event of activityEvents) {
        window.removeEventListener(event, handleActivity);
      }

      window.removeEventListener("focus", checkExpiration);
      window.removeEventListener("pageshow", checkExpiration);
      window.removeEventListener("storage", checkExpiration);

      document.removeEventListener(
        "visibilitychange",
        checkExpiration
      );
    };
  }, [isAuthed, logout]);

  function continueSession() {
    if (!hasTokens() || getRemainingTime() <= 0) {
      setTerminating(true);
      void logout();
      return;
    }

    const identity = getSessionIdentity();

    if (recordSessionActivity(identity)) {
      setRemaining(getRemainingTime());
    } else {
      setTerminating(true);
      void logout();
    }
  }

  function endSession() {
    setTerminating(true);
    void logout();
  }

  // Do not mount private application content
  // when a restored session has already expired.
  if (
    hasTokens() &&
    (terminating || getRemainingTime() <= 0)
  ) {
    return null;
  }

  const maximumLifetimeRemaining =
    getSessionStartedAt() + MAX_SESSION_LIMIT - Date.now();

  const maximumLifetimeWarning =
    maximumLifetimeRemaining <= WARNING_PERIOD;

  const warningOpen =
    isAuthed &&
    !terminating &&
    remaining > 0 &&
    remaining <= WARNING_PERIOD;

  const seconds = Math.max(
    0,
    Math.ceil(remaining / 1000)
  );

  return (
    <>
      {children}

      <Dialog
        open={warningOpen}
        disableEscapeKeyDown
        fullWidth
        maxWidth="xs"
        aria-labelledby="session-expiration-title"
      >
        <DialogTitle id="session-expiration-title">
          Session expiring
        </DialogTitle>

        <DialogContent>
          <Typography>
            {maximumLifetimeWarning
              ? "Your maximum session duration has been reached or is about to expire. Please sign in again."
              : "For your security, you will be signed out automatically due to inactivity."}
          </Typography>

          <Typography
            sx={{ mt: 3, fontSize: 28, fontWeight: 600 }}
          >
            {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, "0")}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={endSession}>
            Sign out
          </Button>

          {!maximumLifetimeWarning && (
            <Button
              variant="contained"
              onClick={continueSession}
            >
              Stay signed in
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
