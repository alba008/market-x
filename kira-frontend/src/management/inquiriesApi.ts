import { getAccess } from "../auth/tokens";

export type InvestorInquiry = {
  id: number;
  name: string;
  email: string;
  phone: string;
  organization: string;
  interest_type: string;
  message: string;
  status: string;
  created_at: string;
  opportunity: {
    reference: string;
    title: string;
    slug: string;
  };
};

export type InvestorInquiryResponse = {
  count: number;
  results: InvestorInquiry[];
};

function apiOrigin(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;

  return (configured || "http://127.0.0.1:8000")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");
}

export async function fetchInvestorInquiries(): Promise<InvestorInquiryResponse> {
  const access = getAccess();

  if (!access) {
    throw new Error("Please sign in to access investor inquiries.");
  }

  const response = await fetch(
    `${apiOrigin()}/api/opportunities/management/inquiries/`,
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
    throw new Error(`Unable to load investor inquiries (HTTP ${response.status}).`);
  }

  return (await response.json()) as InvestorInquiryResponse;
}
