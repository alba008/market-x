import { getAccess } from "../auth/tokens";
import type {
  NewOpportunity,
  CreatedOpportunity,
} from "./createOpportunityApi";

export async function updateOpportunity(
  opportunityId: number,
  changes: Partial<NewOpportunity>
): Promise<CreatedOpportunity> {
  const token = getAccess();

  if (!token) {
    throw new Error("Please sign in to continue.");
  }

  const base = (
    import.meta.env.VITE_API_BASE_URL ||
    "http://127.0.0.1:8000"
  )
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");

  const response = await fetch(
    `${base}/api/opportunities/management/opportunities/${opportunityId}/`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "omit",
      cache: "no-store",
      body: JSON.stringify(changes),
    }
  );

  if (response.status === 401) {
    throw new Error("Your session has expired. Sign in again.");
  }

  if (response.status === 403) {
    throw new Error("Management authorization required.");
  }

  if (response.status === 409) {
    throw new Error(
      "This opportunity is published and cannot be edited directly. A separate review workflow is required."
    );
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (data && typeof data === "object") {
      const errors = Object.entries(data)
        .map(([field, value]) =>
          `${field}: ${Array.isArray(value) ? value.join(", ") : String(value)}`
        )
        .join("; ");

      throw new Error(errors || "Unable to update opportunity.");
    }

    throw new Error(`Update failed (HTTP ${response.status}).`);
  }

  return data as CreatedOpportunity;
}
