import { getAccess } from "../auth/tokens";

export type OpportunityWorkflowAction = "submit" | "return" | "approve";

export type OpportunityWorkflowResult = {
  id: number;
  reference: string;
  status: string;
  visibility: string;
  event_id: number;
  action: string;
};

export async function runOpportunityWorkflow(
  opportunityId: number,
  action: OpportunityWorkflowAction,
): Promise<OpportunityWorkflowResult> {
  const token = getAccess();

  if (!token) {
    throw new Error("Please sign in to Management Office.");
  }

  const base = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

  const response = await fetch(
    `${base}/api/opportunities/management/opportunities/${opportunityId}/workflow/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      credentials: "omit",
      cache: "no-store",
      body: JSON.stringify({ action }),
    },
  );

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      payload &&
      typeof payload === "object" &&
      "detail" in payload &&
      typeof payload.detail === "string"
        ? payload.detail
        : null;

    if (response.status === 401) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    if (response.status === 403) {
      throw new Error("You do not have permission to manage publication.");
    }

    if (response.status === 409) {
      throw new Error(detail || "The opportunity status has changed. Refresh and try again.");
    }

    throw new Error(detail || `Workflow request failed (${response.status}).`);
  }

  return payload as OpportunityWorkflowResult;
}
