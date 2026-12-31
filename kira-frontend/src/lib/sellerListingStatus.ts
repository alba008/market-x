// MAKUTANONI_SELLER_STATUS_V1

export type SellerListingState =
  | "draft"
  | "pending"
  | "approved"
  | "published"
  | "rejected"
  | "sold"
  | "archived"
  | "unknown";

export type ModeratedListing = {
  status?: string | null;
  moderationStatus?: string | null;
  submittedAt?: string | null;
};

export function sellerListingState(
  listing: ModeratedListing
): SellerListingState {
  const status = String(listing.status || "").toUpperCase();
  const moderation = String(
    listing.moderationStatus || ""
  ).toUpperCase();

  if (status === "SOLD") return "sold";
  if (status === "ARCHIVED") return "archived";
  if (moderation === "REJECTED") return "rejected";

  if (
    status === "PUBLISHED" &&
    moderation === "APPROVED"
  ) return "published";

  if (status === "DRAFT") {
    if (
      moderation === "APPROVED" &&
      listing.submittedAt
    ) return "approved";

    if (moderation === "PENDING") {
      return listing.submittedAt ? "pending" : "draft";
    }
  }

  return "unknown";
}

export const sellerStatusMeta: Record<
  SellerListingState,
  { label: string; color: string; background: string }
> = {
  draft: {
    label: "Draft",
    color: "#666666",
    background: "#F2F2F2",
  },
  pending: {
    label: "Pending review",
    color: "#91651D",
    background: "#FFF5DF",
  },
  approved: {
    label: "Ready to publish",
    color: "#2459A6",
    background: "#EDF3FC",
  },
  published: {
    label: "Published",
    color: "#287D3C",
    background: "#EDF7EF",
  },
  rejected: {
    label: "Rejected",
    color: "#B42318",
    background: "#FDEEEE",
  },
  sold: {
    label: "Sold",
    color: "#444444",
    background: "#EEEEEE",
  },
  archived: {
    label: "Archived",
    color: "#777777",
    background: "#F2F2F2",
  },
  unknown: {
    label: "Status unavailable",
    color: "#777777",
    background: "#F2F2F2",
  },
};
