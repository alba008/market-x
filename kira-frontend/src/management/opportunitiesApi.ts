import { getAccess } from "../auth/tokens";

export type ManagedOpportunity = {
  id: number;
  reference: string;
  title: string;
  slug: string;
  sector: string;
  opportunity_type: string;
  country: string;
  region: string;
  public_summary: string;
  public_description: string;
  status: string;
  visibility: string;
  created_at: string;
  updated_at: string | null;
};

export type ManagedOpportunitiesResponse = {
  count: number;
  results: ManagedOpportunity[];
};

function apiOrigin(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;

  return (configured || "http://127.0.0.1:8000")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");
}

export async function fetchManagedOpportunities():
  Promise<ManagedOpportunitiesResponse> {

  const access = getAccess();

  if (!access) {
    throw new Error("Please sign in to access Opportunity Management.");
  }

  const response = await fetch(
    `${apiOrigin()}/api/opportunities/management/opportunities/`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${access}`,
        Accept: "application/json",
      },
      cache: "no-store",
      credentials: "omit",
    }
  );

  if (response.status === 401) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (response.status === 403) {
    throw new Error("Your account does not have management permissions.");
  }

  if (!response.ok) {
    throw new Error(
      `Unable to load opportunities (HTTP ${response.status}).`
    );
  }

  return (await response.json()) as ManagedOpportunitiesResponse;
}
