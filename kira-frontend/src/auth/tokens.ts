// src/auth/tokens.ts
// MAKUTANONI_SESSION_MANAGER_V1

const ACCESS_KEY = "accessToken";
const REFRESH_KEY = "refreshToken";

// MAKUTANONI_SESSION_IDENTITY_V1
const SESSION_KEY = "makutanoniSessionId";

// MAKUTANONI_SESSION_TIMESTAMPS_V1

const SESSION_STARTED_KEY = "makutanoniSessionStartedAt";
const LAST_ACTIVITY_KEY = "makutanoniLastActivityAt";

function readSessionTimestamp(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;

    const value = Number(raw);

    return Number.isFinite(value) &&
      value > 0 &&
      value <= Date.now()
      ? value
      : 0;
  } catch {
    return 0;
  }
}

export function getSessionStartedAt(): number {
  return readSessionTimestamp(SESSION_STARTED_KEY);
}

export function getLastActivityAt(): number {
  return readSessionTimestamp(LAST_ACTIVITY_KEY);
}

export function recordSessionActivity(
  expectedIdentity: string
): boolean {
  if (
    !hasTokens() ||
    getSessionIdentity() !== expectedIdentity ||
    !getSessionStartedAt() ||
    !getLastActivityAt()
  ) {
    return false;
  }

  try {
    localStorage.setItem(
      LAST_ACTIVITY_KEY,
      String(Date.now())
    );

    return true;
  } catch {
    return false;
  }
}

function initializeSessionTimestamps() {
  const now = String(Date.now());

  localStorage.setItem(SESSION_STARTED_KEY, now);
  localStorage.setItem(LAST_ACTIVITY_KEY, now);
}


export function getSessionIdentity(): string {
  if (!hasTokens()) return "anonymous";

  try {
    return localStorage.getItem(SESSION_KEY)
      || "legacy-authenticated";
  } catch {
    return "anonymous";
  }
}

function createSessionIdentity(): string {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, "0")
  ).join("");
}

type SessionListener = () => void;

const listeners = new Set<SessionListener>();

let sessionGeneration = 0;

function notifySessionChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function getSessionGeneration(): number {
  return sessionGeneration;
}

export function subscribeToSession(
  listener: SessionListener
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getAccess(): string {
  try {
    return localStorage.getItem(ACCESS_KEY) || "";
  } catch {
    return "";
  }
}

export function getRefresh(): string {
  try {
    return localStorage.getItem(REFRESH_KEY) || "";
  } catch {
    return "";
  }
}

export function setTokens(
  access: string,
  refresh: string
) {
  if (!access || !refresh) {
    throw new Error("Invalid session tokens.");
  }

  try {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  } catch (error) {
    clearTokens();
    throw error;
  }

  notifySessionChange();
}

export function beginSession(
  access: string,
  refresh: string
) {
  sessionGeneration += 1;

  try {
    localStorage.setItem(SESSION_KEY, createSessionIdentity());
    initializeSessionTimestamps();
    setTokens(access, refresh);
  } catch (error) {
    clearTokens();
    throw error;
  }
}

export function updateSessionTokens(
  access: string,
  refresh: string,
  expectedGeneration: number,
  expectedRefresh: string
): boolean {
  if (
    sessionGeneration !== expectedGeneration ||
    getRefresh() !== expectedRefresh
  ) {
    return false;
  }

  setTokens(access, refresh);
  return true;
}

export function clearTokens() {
  sessionGeneration += 1;

  for (const key of [
    ACCESS_KEY,
    REFRESH_KEY,
    SESSION_KEY,
    SESSION_STARTED_KEY,
    LAST_ACTIVITY_KEY,
    "access",
    "refresh",
    "authUser",
    "userName",
  ]) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  notifySessionChange();
}

export function hasTokens(): boolean {
  return Boolean(getAccess() && getRefresh());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (
      event.storageArea === window.localStorage &&
      (
        event.key === ACCESS_KEY ||
        event.key === REFRESH_KEY ||
        event.key === SESSION_KEY ||
        event.key === "authUser" ||
        event.key === null
      )
    ) {
      sessionGeneration += 1;
      notifySessionChange();
    }
  });
}
