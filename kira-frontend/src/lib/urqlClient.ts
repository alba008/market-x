import { getSessionIdentity } from "../auth/tokens";
// src/lib/urqlClient.ts
import { Client, cacheExchange, fetchExchange } from "urql";
import { authExchange } from "@urql/exchange-auth";
import { mapExchange } from "@urql/core";
// MAKUTANONI_REFRESH_SESSION_GUARD_V1
import {
  getAccess,
  getRefresh,
  getSessionGeneration,
  updateSessionTokens,
  clearTokens,
} from "../auth/tokens";
import { friendlyGraphQLErrorMessage } from "../graphql/friendlyErrors";

// ✅ matches your schema: refreshToken(refresh:String!) -> { access refresh }
const REFRESH_MUTATION = `
mutation Refresh($refresh: String!) {
  refreshToken(refresh: $refresh) { access refresh }
}
`;

function stripTrailingSlashes(url: string) {
  return (url || "").trim().replace(/\/+$/, "");
}

function resolveGraphqlUrl(): string {
  const env = import.meta.env;

  // Prefer explicit GraphQL URL
  const direct = stripTrailingSlashes(env.VITE_GRAPHQL_URL || env.VITE_GQL_URL || "");
  if (direct) return direct;

  // Common: API base URL
  const apiBase = stripTrailingSlashes(env.VITE_API_BASE_URL || env.VITE_API_URL || "");
  if (apiBase) return `${apiBase}/graphql`;

  // Other fallbacks some projects use
  const backend = stripTrailingSlashes(env.VITE_BACKEND_URL || env.VITE_MEDIA_BASE_URL || "");
  if (backend) return `${backend}/graphql`;

  // Same-origin fallback
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${stripTrailingSlashes(window.location.origin)}/graphql`;
  }

  return "";
}

const GRAPHQL_URL = resolveGraphqlUrl();

if (!GRAPHQL_URL) {
  // eslint-disable-next-line no-console
  console.error(
    "GraphQL URL is missing. Set VITE_GRAPHQL_URL (recommended) or VITE_API_BASE_URL and restart Vite."
  );
}

// --- Auth helpers ---

// MAKUTANONI_INDEPENDENT_LOGOUT_V1

export async function revokeServerSession(
  access: string,
  refresh: string
): Promise<boolean> {
  if (!refresh) return false;

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    10000
  );

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (access) {
      headers.Authorization = `Bearer ${access}`;
    }

    const response = await fetch(
      GRAPHQL_URL || "http://127.0.0.1:8000/graphql",
      {
        method: "POST",
        headers,
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
        body: JSON.stringify({
          query: `
            mutation Logout($refresh: String!) {
              logout(refresh: $refresh)
            }
          `,
          variables: { refresh },
        }),
      }
    );

    if (!response.ok) return false;

    const result = await response.json();

    if (result?.errors?.length) return false;

    return result?.data?.logout === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}



// MAKUTANONI_SHARED_REFRESH_V1

type RefreshResult =
  | { status: "success"; access: string; refresh: string }
  | { status: "invalid" }
  | { status: "temporary" };

async function requestRotatedTokens(
  refresh: string
): Promise<RefreshResult> {

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    15000
  );

  try {
    const response = await fetch(
      GRAPHQL_URL || "http://127.0.0.1:8000/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify({
          query: REFRESH_MUTATION,
          variables: { refresh },
        }),
      }
    );

    if (!response.ok) {
      return { status: "temporary" };
    }

    const result = await response.json();

    const tokens = result?.data?.refreshToken;

    if (tokens?.access && tokens?.refresh) {
      return {
        status: "success",
        access: tokens.access,
        refresh: tokens.refresh,
      };
    }

    const errors = result?.errors || [];

    if (errors.some(
      (error: any) =>
        error?.extensions?.code === "RATE_LIMITED"
    )) {
      return { status: "temporary" };
    }

    if (errors.some(
      (error: any) =>
        /invalid|expired|blacklisted/i.test(
          String(error?.message || "")
        )
    )) {
      return { status: "invalid" };
    }

    return { status: "temporary" };

  } catch {
    return { status: "temporary" };

  } finally {
    clearTimeout(timeout);
  }
}

const pendingRefreshes = new Map<
  string,
  Promise<string | null>
>();

export function refreshCurrentSession():
  Promise<string | null> {

  const identity = getSessionIdentity();
  const originalRefresh = getRefresh();

  if (identity === "anonymous" || !originalRefresh) {
    return Promise.resolve(null);
  }

  const existing = pendingRefreshes.get(identity);

  if (existing) return existing;

  const performRefresh = async ():
    Promise<string | null> => {

    if (getSessionIdentity() !== identity) {
      return null;
    }

    const refresh = getRefresh();

    if (!refresh) return null;

    // Another tab may have refreshed while we waited.
    if (refresh !== originalRefresh) {
      return getAccess() || null;
    }

    const generation = getSessionGeneration();

    const result = await requestRotatedTokens(refresh);

    if (
      getSessionIdentity() !== identity ||
      getSessionGeneration() !== generation ||
      getRefresh() !== refresh
    ) {
      // Revoke a newly rotated token if its session ended.
      if (
        result.status === "success" &&
        getSessionIdentity() !== identity
      ) {
        void revokeServerSession(
          result.access,
          result.refresh
        );
      }

      return getSessionIdentity() === identity
        ? getAccess() || null
        : null;
    }

    if (result.status === "invalid") {
      clearTokens();
      return null;
    }

    if (result.status === "temporary") {
      return null;
    }

    const accepted = updateSessionTokens(
      result.access,
      result.refresh,
      generation,
      refresh
    );

    return accepted ? result.access : null;
  };

  const task = Promise.resolve()
    .then(async (): Promise<string | null> => {
      if (
        typeof navigator !== "undefined" &&
        navigator.locks
      ) {
        return await navigator.locks.request(
          "makutanoni-auth-refresh",
          performRefresh
        );
      }

      return await performRefresh();
    })
    .catch(() => null)
    .finally(() => {
      pendingRefreshes.delete(identity);
    });

  pendingRefreshes.set(identity, task);

  return task;
}

function isAuthErrorMessage(msg: string) {
  const m = (msg || "").toLowerCase();
  return (
    m.includes("authentication required") ||
    m.includes("not authenticated") ||
    m.includes("unauthenticated") ||
    m.includes("signature has expired") ||
    m.includes("invalid token") ||
    m.includes("token is invalid") ||
    m.includes("jwt")
  );
}

/**
 * ✅ Global friendly error exchange
 * This ensures ANY component that renders error.message sees friendly text.
 */
const friendlyErrorsExchange = mapExchange({
  onError(error) {
    if (error?.graphQLErrors?.length) {
      error.graphQLErrors.forEach((ge: any) => {
        ge.message = friendlyGraphQLErrorMessage(ge.message);
      });
    }
    if (error?.networkError) {
      (error as any).networkError.message = friendlyGraphQLErrorMessage(
        (error.networkError as any).message
      );
    }
  },
});

// MAKUTANONI_SESSION_CACHE_FACTORY_V1
// MAKUTANONI_SESSION_BOUND_CLIENT_V1
export function createUrqlClient(
  sessionIdentity: string = getSessionIdentity()
): Client {

  const isCurrentSession = () =>
    getSessionIdentity() === sessionIdentity;

  return new Client({

  fetch: (input, init) => {
    if (!isCurrentSession()) {
      return Promise.reject(
        new Error("Authentication session changed.")
      );
    }

    return fetch(input, init);
  },
  url: GRAPHQL_URL || "http://127.0.0.1:8000/graphql",
  exchanges: [
    cacheExchange,

    // ✅ Friendly errors should run before auth refresh handling (so UI always gets clean text)
    friendlyErrorsExchange,

    authExchange(async (utils) => {


      return {
        addAuthToOperation(operation) {
          if (!isCurrentSession()) return operation;

          const access = getAccess();
          if (!access) return operation;

          return utils.appendHeaders(operation, {
            Authorization: `Bearer ${access}`,
          });
        },

        didAuthError(error) {
          return (error.graphQLErrors || []).some((e) => isAuthErrorMessage(e.message || ""));
        },

        async refreshAuth() {
          if (!isCurrentSession()) return;

          await refreshCurrentSession();
        },

      };
    }),

    fetchExchange,
  ],
});
}

// Existing client retained for compatibility.
export const urqlClient = createUrqlClient();
