// MAKUTANONI_HOMEPAGE_IMAGE_ROTATION_V1

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "urql";

const STORAGE_KEY = "makutanoni:homepage-category-images:v1";

const QUERY = `
  query HomepageCategoryImages {
    homepageCategoryImages {
      categorySlug
      imageUrls
    }
  }
`;

type Category = {
  slug: string;
  representativeImageUrl?: string | null;
};

type ImagePool = {
  categorySlug: string;
  imageUrls: string[];
};

type QueryData = {
  homepageCategoryImages: ImagePool[];
};

type Selection = Record<string, string>;

function normalizeSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

function readPrevious(): Selection {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = JSON.parse(raw || "{}");

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([key, value]) =>
          Boolean(key) && typeof value === "string"
      )
    );
  } catch {
    return {};
  }
}

function chooseImage(
  urls: string[],
  previous?: string
): string {
  if (!urls.length) return "";

  const alternatives = urls.filter(
    (url) => url !== previous
  );

  const candidates = alternatives.length
    ? alternatives
    : urls;

  return candidates[
    Math.floor(Math.random() * candidates.length)
  ];
}

export function useHomepageCategoryImages(
  categories: Category[],
  resolveMediaUrl: (raw?: string | null) => string
) {
  const [{ data, error, fetching }] = useQuery<QueryData>({
    query: QUERY,
    requestPolicy: "network-only",
  });

  const [previous] = useState(readPrevious);

  const [selection, setSelection] =
    useState<Selection | null>(null);

  useEffect(() => {
    if (selection !== null || fetching || error) return;

    const pools = data?.homepageCategoryImages;

    if (!Array.isArray(pools)) return;

    const next: Selection = Object.create(null);

    for (const pool of pools) {
      const slug = normalizeSlug(pool.categorySlug);

      if (!slug || !Array.isArray(pool.imageUrls)) continue;

      const urls = Array.from(
        new Set(
          pool.imageUrls
            .filter((url) => typeof url === "string")
            .map(resolveMediaUrl)
            .filter(Boolean)
        )
      );

      const chosen = chooseImage(urls, previous[slug]);

      if (chosen) next[slug] = chosen;
    }

    setSelection((current) => current ?? next);
  }, [
    data,
    error,
    fetching,
    previous,
    selection,
    resolveMediaUrl,
  ]);

  useEffect(() => {
    if (selection === null) return;

    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(selection)
      );
    } catch {
      // Rotation still works without browser storage.
    }
  }, [selection]);

  return useMemo(() => {
    return categories
      .map((category) => {
        const slug = normalizeSlug(category.slug);

        const imageUrl =
          selection?.[slug] ||
          resolveMediaUrl(category.representativeImageUrl);

        return {
          categorySlug: category.slug,
          imageUrl,
        };
      })
      .filter((item) => Boolean(item.imageUrl));
  }, [categories, selection, resolveMediaUrl]);
}
