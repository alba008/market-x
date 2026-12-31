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

  const normalize = (value: string) =>
    value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");

  const aliases: Record<string, string> = {
    fuel: "fuel_type",
    fueltype: "fuel_type",
    transmission_type: "transmission",
    gearbox: "transmission",
    model_year: "year",
    manufacture_year: "year",
    year_of_manufacture: "year",
    odometer: "mileage",
    kilometers: "mileage",
    drive: "drive_type",
    drivetrain: "drive_type",
    engine_capacity: "engine_size",
  };

  const priority = [
    "year",
    "transmission",
    "fuel_type",
    "mileage",
    "drive_type",
    "engine_size",
    "condition",
    "bedrooms",
    "bathrooms",
    "storage",
    "ram",
    "screen_size",
    "capacity",
    "area",
  ];

  const values = new Map<string, string>();

  for (const item of attributes) {
    if (
      item.value == null ||
      typeof item.value === "object" ||
      typeof item.value === "boolean"
    ) continue;

    const rawKey = normalize(item.attribute.key);
    const rawLabel = normalize(item.attribute.label);

    const candidates = [
      aliases[rawKey] || rawKey,
      aliases[rawLabel] || rawLabel,
    ];

    const key = candidates.find((k) => priority.includes(k));

    if (!key || values.has(key)) continue;

    let value = String(item.value).replace(/_/g, " ").trim();

    if (!value) continue;

    if (key === "mileage" && Number.isFinite(Number(value))) {
      value = `${Number(value).toLocaleString()} km`;
    } else if (key === "bedrooms") {
      value = `${value} beds`;
    } else if (key === "bathrooms") {
      value = `${value} baths`;
    } else if (key === "transmission" || key === "fuel_type" || key === "condition") {
      value = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    }

    values.set(key, value);
  }

  return priority
    .filter((key) => values.has(key))
    .map((key) => values.get(key)!)
    .slice(0, limit);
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
