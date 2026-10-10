// src/lib/urqlClient.ts
import { Client, cacheExchange, fetchExchange } from "urql";
import { authExchange } from "@urql/exchange-auth";
import { mapExchange } from "@urql/core";
import { getAccess, getRefresh, setTokens, clearTokens } from "../auth/tokens";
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

async function refreshTokens(): Promise<{ access: string; refresh: string } | null> {
  const refresh = getRefresh();
  if (!refresh) return null;

  const url = GRAPHQL_URL || "http://127.0.0.1:8000/graphql";

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: REFRESH_MUTATION, variables: { refresh } }),
  });

  const json = await res.json().catch(() => null);
  const tokens = json?.data?.refreshToken; // <-- IMPORTANT: matches mutation name refreshToken

  if (!tokens?.access || !tokens?.refresh) return null;
  return { access: tokens.access, refresh: tokens.refresh };
}

function isAuthErrorMessage(msg: string) {
  const m = (msg || "").toLowerCase();
  return (
    m.includes("authentication required") ||
    m.includes("not authenticated") ||
    m.includes("unauthenticated") ||
    m.includes("permission denied") ||
    m.includes("forbidden") ||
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

export const urqlClient = new Client({
  url: GRAPHQL_URL || "http://127.0.0.1:8000/graphql",
  exchanges: [
    cacheExchange,

    // ✅ Friendly errors should run before auth refresh handling (so UI always gets clean text)
    friendlyErrorsExchange,

    authExchange(async (utils) => {
      let refreshing: Promise<void> | null = null;

      return {
        addAuthToOperation(operation) {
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
          // ✅ prevent multiple simultaneous refresh calls
          if (!refreshing) {
            refreshing = (async () => {
              const tokens = await refreshTokens();
              if (!tokens) {
                clearTokens();
                return;
              }
              setTokens(tokens.access, tokens.refresh);
            })().finally(() => {
              refreshing = null;
            });
          }

          await refreshing;
        },
      };
    }),

    fetchExchange,
  ],
});
