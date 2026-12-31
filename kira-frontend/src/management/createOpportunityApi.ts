import { getAccess } from "../auth/tokens";

export type NewOpportunity = {
  reference: string;
  title: string;
  slug: string;
  sector: string;
  opportunity_type: string;
  country: string;
  region: string;
  public_summary: string;
  public_description: string;
};

export type CreatedOpportunity = {
  id: number;
  reference: string;
  title: string;
  slug: string;
  status: "draft";
  visibility: "private";
};

export async function createOpportunity(
  opportunity: NewOpportunity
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
    `${base}/api/opportunities/management/opportunities/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "omit",
      cache: "no-store",
      body: JSON.stringify(opportunity),
    }
  );

  if (response.status === 401) {
    throw new Error("Your session has expired. Sign in again.");
  }

  if (response.status === 403) {
    throw new Error("Management authorization required.");
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (data && typeof data === "object") {
      const errors = Object.entries(data)
        .map(([field, value]) =>
          `${field}: ${Array.isArray(value) ? value.join(", ") : String(value)}`
        )
        .join("; ");

      throw new Error(errors || "Unable to create opportunity.");
    }

    throw new Error(`Unable to create opportunity (HTTP ${response.status}).`);
  }

  return data as CreatedOpportunity;
}
