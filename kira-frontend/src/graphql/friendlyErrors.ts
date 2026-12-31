// MAKUTANONI_FRIENDLY_ERRORS_V2

export function friendlyGraphQLErrorMessage(raw?: string): string {
  const original = String(raw ?? "").trim();

  // urql CombinedError may prefix messages with [GraphQL] or [Network].
  const cleaned = original
    .replace(/^(?:\[(?:GraphQL|Network)\]\s*)+/gi, "")
    .trim();

  const m = cleaned.toLowerCase();

  if (!m) {
    return "Something went wrong. Please try again.";
  }

  if (
    m.includes("invalid username or password") ||
    m.includes("invalid credentials") ||
    m.includes("incorrect password") ||
    m.includes("no active account found")
  ) {
    return "We couldn't sign you in. Check your username and password, then try again.";
  }

  if (
    m.includes("dealer access required") ||
    m.includes("dealer profile not found") ||
    m.includes("seller access required")
  ) {
    return "Complete your seller profile to start selling on Makutanoni.";
  }

  if (
    m.includes("authentication required") ||
    m.includes("not authenticated") ||
    m.includes("unauthenticated")
  ) {
    return "Please sign in to continue.";
  }

  if (
    m.includes("invalid token") ||
    m.includes("token is invalid") ||
    m.includes("token expired") ||
    m.includes("token has expired") ||
    m.includes("signature has expired")
  ) {
    return "Your session has expired. Please sign in again.";
  }

  if (
    m.includes("permission denied") ||
    m.includes("not authorized") ||
    m.includes("forbidden") ||
    m.includes("don't have permission") ||
    m.includes("do not have permission")
  ) {
    return "You don't have permission to perform this action.";
  }

  if (
    m.includes("failed to fetch") ||
    m.includes("network error") ||
    m.includes("network request failed") ||
    m.includes("load failed")
  ) {
    return "We couldn't connect to Makutanoni. Please check your connection and try again.";
  }

  if (
    m.includes("internal server error") ||
    m.includes("server error") ||
    m.includes("traceback")
  ) {
    return "Something went wrong on our side. Please try again later.";
  }

  if (/^photo [0-9]+ could not be uploaded[.]?$/i.test(cleaned)) {
    return cleaned + " Please try again.";
  }

  // Preserve useful, nontechnical validation messages.
  // Hide raw GraphQL internals, stack traces and unknown server failures.
  if (
    /^(please |enter |select |choose |missing |required |invalid |must |cannot |can't |unable to |not found)/i.test(cleaned) &&
    !/[{}<>]|\\b(query|mutation|resolver|traceback|exception|database|sql|graphql)\\b/i.test(cleaned)
  ) {
    return cleaned;
  }

  return "We couldn't complete your request. Please try again.";
}

export function isAuthErrorMessage(raw?: string): boolean {
  const m = String(raw ?? "").toLowerCase();

  return (
    m.includes("authentication required") ||
    m.includes("not authenticated") ||
    m.includes("unauthenticated") ||
    m.includes("invalid token") ||
    m.includes("token is invalid") ||
    m.includes("token expired") ||
    m.includes("signature has expired")
  );
}
