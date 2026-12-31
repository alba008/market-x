// MAKUTANONI_VERIFIED_FRONTEND_AUTH_V1
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useMutation } from "urql";
import {
  revokeServerSession,
  refreshCurrentSession,
} from "../lib/urqlClient";
import {
  LOGIN_MUTATION,
  REGISTER_MUTATION,
} from "../graphql/auth";
// MAKUTANONI_AUTH_SESSION_SYNC_V1
import {
  getAccess,
  getRefresh,
  hasTokens,
  beginSession,
  clearTokens,
  getSessionGeneration,
  subscribeToSession,
} from "../auth/tokens";
// MAKUTANONI_AUTH_CONTEXT_FRIENDLY_ERRORS_V1
import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";

type User = {
  id: string;
  username: string;
  email: string;
  role?: string;
  isStaff?: boolean;
  isSuperuser?: boolean;
};

type AuthContextValue = {
  user: User | null;
  isAuthed: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string) => Promise<string>;
  logout: () => Promise<void>;
  refresh: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getLS(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function setLS(key: string, val: string | null) {
  try {
    if (val === null) localStorage.removeItem(key);
    else localStorage.setItem(key, val);
  } catch {}
}

function loadUser(): User | null {
  const raw = getLS("authUser");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(
    () => hasTokens() ? loadUser() : null
  );

  const [sessionActive, setSessionActive] = useState(
    () => hasTokens()
  );

  useEffect(() => {
    function synchronizeSession() {
      const active = hasTokens();

      setSessionActive(active);
      setUser(active ? loadUser() : null);
    }

    const unsubscribe = subscribeToSession(synchronizeSession);

    synchronizeSession();

    return unsubscribe;
  }, []);

  const [, doLogin] = useMutation(LOGIN_MUTATION);
  const [, doRegister] = useMutation(REGISTER_MUTATION);

  const isAuthed = sessionActive && Boolean(user);

  function setSession(access: string, refresh: string, u: User) {
    setLS("authUser", JSON.stringify(u));
    setLS("userName", u.username);

    beginSession(access, refresh);

    setSessionActive(true);
    setUser(u);
  }

  function clearSession() {
    clearTokens();              // ✅ unified
    setLS("authUser", null);
    setLS("userName", null);
    setSessionActive(false);
    setUser(null);
  }

  async function login(email: string, password: string) {
    const generation = getSessionGeneration();
    const res = await doLogin({ email: email.trim().toLowerCase(), password });

    if (getSessionGeneration() !== generation) {
      throw new Error("Session changed. Please try again.");
    }
    if (res.error) {
      throw new Error(friendlyGraphQLErrorMessage(res.error.message));
    }

    const payload = res.data?.login;
    const u: User | undefined = payload?.user;
    const tokens = payload?.tokens;

    if (!u || !tokens?.access || !tokens?.refresh) {
      throw new Error("Login did not return expected user/tokens.");
    }

    setSession(tokens.access, tokens.refresh, u);
  }

  async function register(
    username: string,
    email: string
  ): Promise<string> {

    const generation = getSessionGeneration();

    const res = await doRegister({
      username: username.trim(),
      email: email.trim().toLowerCase(),
    });

    if (getSessionGeneration() !== generation) {
      throw new Error("Session changed. Please try again.");
    }

    if (res.error) {
      throw new Error(
        friendlyGraphQLErrorMessage(res.error.message)
      );
    }

    const payload = res.data?.register;

    if (payload?.verificationRequired !== true) {
      throw new Error("Registration could not be confirmed.");
    }

    return payload.message ||
      "Check your email to activate your account.";
  }

  // MAKUTANONI_SHARED_REFRESH_V1

  async function refresh(): Promise<string | null> {
    return refreshCurrentSession();
  }

  // MAKUTANONI_INDEPENDENT_LOGOUT_V1

  async function logout() {
    const accessToken = getAccess();
    const refreshToken = getRefresh();

    // Terminate local access immediately.
    clearSession();

    // Never restore credentials after logout.
    if (!refreshToken) return;

    const revoked = await revokeServerSession(
      accessToken,
      refreshToken
    );

    if (!revoked) {
      console.warn(
        "Server session revocation could not be confirmed."
      );
    }
  }

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthed, login, register, logout, refresh }),
    [user, isAuthed]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
