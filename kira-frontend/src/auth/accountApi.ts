// MAKUTANONI_ACCOUNT_SECURITY_API_V1

function resolveAuthBase(): string {
  const env = import.meta.env;

  const configured =
    env.VITE_API_BASE_URL ||
    env.VITE_API_URL ||
    env.VITE_BACKEND_URL ||
    env.VITE_GRAPHQL_URL ||
    env.VITE_GQL_URL ||
    window.location.origin;

  return String(configured)
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/graphql$/i, "")
    .replace(/\/api$/i, "") + "/api/auth";
}

type AccountAction =
  | "verify-email"
  | "resend-verification"
  | "request-password-reset"
  | "reset-password";

export async function accountRequest(
  action: AccountAction,
  payload: Record<string, string>
) {
  const controller = new AbortController();

  const timeout = window.setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      `${resolveAuthBase()}/${action}/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal,
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(
          "Too many attempts. Please try again later."
        );
      }

      const message =
        data?.message || data?.error || data?.detail;

      throw new Error(
        typeof message === "string"
          ? message
          : "Unable to complete your request."
      );
    }

    return data;

  } finally {
    window.clearTimeout(timeout);
  }
}
