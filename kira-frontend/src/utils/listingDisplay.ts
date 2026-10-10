export type ListingAttribute = {
  value: unknown;
  attribute: {
    key: string;
    label: string;
  };
};

export function listingSpecs(
  attributes?: ListingAttribute[] | null,
  limit = 3
): string[] {
  if (!attributes?.length) return [];

  const priority = [
    "transmission",
    "fuel_type",
    "fuel",
    "mileage",
    "year",
    "make",
    "model",
    "condition",
    "bedrooms",
    "bathrooms",
    "storage",
    "brand",
  ];

  const sorted = [...attributes].sort((a, b) => {
    const ai = priority.indexOf(a.attribute.key);
    const bi = priority.indexOf(b.attribute.key);

    return (ai < 0 ? 100 : ai) - (bi < 0 ? 100 : bi);
  });

  return sorted
    .filter((item) => {
      const value = item.value;
      return value !== null &&
        value !== undefined &&
        value !== "" &&
        typeof value !== "object";
    })
    .slice(0, limit)
    .map((item) => {
      const key = item.attribute.key;
      const value = String(item.value);

      if (key === "mileage" && Number.isFinite(Number(value))) {
        return `${Number(value).toLocaleString()} km`;
      }

      return `${item.attribute.label}: ${value}`;
    });
}

export function postedAgo(date?: string | null): string {
  if (!date) return "";

  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return "";

  const elapsed = Math.max(0, Date.now() - timestamp);
  const days = Math.floor(elapsed / 86400000);

  if (days === 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `Posted ${months} month${months === 1 ? "" : "s"} ago`;
  }

  const years = Math.floor(days / 365);
  return `Posted ${years} year${years === 1 ? "" : "s"} ago`;
}
