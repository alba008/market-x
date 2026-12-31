// MAKUTANONI_SHARED_AUTH_REDIRECT_V1

export function getNextPath(search: string) {
  const sp = new URLSearchParams(search);
  const next = (sp.get("next") || "").trim();
  // Only permit safe internal navigation.
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(next)
  ) {
    return "/";
  }

  try {
    const destination = new URL(next, window.location.origin);

    if (destination.origin !== window.location.origin) {
      return "/";
    }

    if (
      /^\/(?:login|register)\/?$/i.test(destination.pathname)
    ) {
      return "/";
    }

    return destination.pathname +
      destination.search +
      destination.hash;
  } catch {
    return "/";
  }
}
