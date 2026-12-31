import { getAccess } from "../auth/tokens";

export type ManagementOverview = {
  opportunities: {
    total: number;
    published: number;
    draft: number;
  };
  inquiries: {
    total: number;
    new: number;
    under_review: number;
  };
  recent_inquiries: Array<{
    id: number;
    name: string;
    organization: string;
    opportunity_reference: string;
    opportunity_title: string;
    status: string;
    created_at: string;
  }>;
};

function apiOrigin(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;

  return (configured || "http://127.0.0.1:8000")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");
}

export async function fetchManagementOverview(): Promise<ManagementOverview> {
  const access = getAccess();

  if (!access) {
    throw new Error("Please sign in to access the Management Office.");
  }

  const response = await fetch(
    `${apiOrigin()}/api/opportunities/management/overview/`,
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
    throw new Error(`Unable to load management data (HTTP ${response.status}).`);
  }

  return (await response.json()) as ManagementOverview;
}
