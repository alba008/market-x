import React, { createContext, useContext, useMemo, useState } from "react";
import { useMutation } from "urql";
import {
  LOGIN_MUTATION,
  LOGOUT_MUTATION,
  REGISTER_MUTATION,
  REFRESH_TOKEN_MUTATION,
} from "../graphql/auth";
import { getAccess, getRefresh, setTokens, clearTokens } from "../auth/tokens";
// MAKUTANONI_AUTH_CONTEXT_FRIENDLY_ERRORS_V1
import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";

type User = { id: string; username: string; email: string; role?: string };

type AuthContextValue = {
  user: User | null;
  isAuthed: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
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
  const [user, setUser] = useState<User | null>(() => loadUser());

  const [, doLogin] = useMutation(LOGIN_MUTATION);
  const [, doRegister] = useMutation(REGISTER_MUTATION);
  const [, doRefresh] = useMutation(REFRESH_TOKEN_MUTATION);
  const [, doLogout] = useMutation(LOGOUT_MUTATION);

  const isAuthed = Boolean(getAccess()); // ✅ unified source

  function setSession(access: string, refresh: string, u: User) {
    setTokens(access, refresh); // ✅ unified
    setLS("authUser", JSON.stringify(u));
    setLS("userName", u.username);
    setUser(u);
  }

  function clearSession() {
    clearTokens();              // ✅ unified
    setLS("authUser", null);
    setLS("userName", null);
    setUser(null);
  }

  async function login(username: string, password: string) {
    const res = await doLogin({ username, password });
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

  async function register(username: string, email: string, password: string) {
    const res = await doRegister({ username, email, password });
    if (res.error) {
      throw new Error(friendlyGraphQLErrorMessage(res.error.message));
    }

    const payload = res.data?.register;
    const u: User | undefined = payload?.user;
    const tokens = payload?.tokens;

    if (!u || !tokens?.access || !tokens?.refresh) {
      throw new Error("Register did not return expected user/tokens.");
    }

    setSession(tokens.access, tokens.refresh, u);
  }

  async function refresh(): Promise<string | null> {
    const refreshToken = getRefresh(); // ✅ unified
    if (!refreshToken) return null;

    const res = await doRefresh({ refresh: refreshToken });
    if (res.error) return null;

    const t = res.data?.refreshToken;
    if (!t?.access || !t?.refresh) return null;

    setTokens(t.access, t.refresh); // ✅ unified
    return t.access;
  }

  async function logout() {
    const refreshToken = getRefresh(); // ✅ unified
    try {
      if (refreshToken) await doLogout({ refresh: refreshToken });
    } finally {
      clearSession();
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
