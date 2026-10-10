export function friendlyGraphQLErrorMessage(raw?: string) {
    const msg = String(raw || "");
    const m = msg.toLowerCase();
  
    if (m.includes("authentication required") || m.includes("not authenticated")) {
      return "Please sign in to continue. Your session may have expired.";
    }
    if (m.includes("invalid token") || (m.includes("token") && m.includes("expired"))) {
      return "Your session expired. Please log in again.";
    }
    if (m.includes("forbidden") || m.includes("not authorized") || m.includes("permission")) {
      return "You don’t have permission to view this page.";
    }
    return msg;
  }
  
  export function isAuthErrorMessage(raw?: string) {
    const m = String(raw || "").toLowerCase();
    return (
      m.includes("authentication required") ||
      m.includes("not authenticated") ||
      m.includes("invalid token") ||
      (m.includes("token") && m.includes("expired"))
    );
  }
  