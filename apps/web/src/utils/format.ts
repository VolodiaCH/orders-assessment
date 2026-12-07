import type { ProductCategory } from "@orders/shared";

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const CATEGORY_LABELS: Record<Exclude<ProductCategory, null>, string> = {
  furniture: "Furniture",
  electronics: "Electronics",
};

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return TIMESTAMP_FORMATTER.format(date);
}

export function formatProductCategory(
  category: ProductCategory,
  nullLabel = "General",
): string {
  if (category === null) {
    return nullLabel;
  }

  return CATEGORY_LABELS[category];
}
