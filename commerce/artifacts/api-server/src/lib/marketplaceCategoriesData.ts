export interface DefaultMotherCategoryDef {
  name: string;
  slug: string;
  sortOrder: number;
}

export function slugifyCategoryName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Exact 1-to-1 match with Looma Marketplace's 24 default categories
 * (ALL_MARKETPLACE_CATEGORIES in src/utils/marketplaceLogic.ts).
 * Provisioned as protected Mother Categories in every Seller Studio store so
 * merchants can create custom subcategories underneath them without deleting them.
 */
export const DEFAULT_MARKETPLACE_MOTHER_CATEGORIES: readonly DefaultMotherCategoryDef[] = [
  { name: "Antiques & Collectibles", slug: "antiques-collectibles", sortOrder: 1 },
  { name: "Apparel", slug: "apparel", sortOrder: 2 },
  { name: "Appliances", slug: "appliances", sortOrder: 3 },
  { name: "Arts & Crafts", slug: "arts-crafts", sortOrder: 4 },
  { name: "Auto parts", slug: "auto-parts", sortOrder: 5 },
  { name: "Baby & kids", slug: "baby-kids", sortOrder: 6 },
  { name: "Books, Movies & Music", slug: "books-movies-music", sortOrder: 7 },
  { name: "Digital & Studio", slug: "digital-studio", sortOrder: 8 },
  { name: "Electronics & computers", slug: "electronics-computers", sortOrder: 9 },
  { name: "Furniture", slug: "furniture", sortOrder: 10 },
  { name: "Health & Beauty", slug: "health-beauty", sortOrder: 11 },
  { name: "Home & Ceramics", slug: "home-ceramics", sortOrder: 12 },
  { name: "Home & Garden", slug: "home-garden", sortOrder: 13 },
  { name: "Jewelry & Accessories", slug: "jewelry-accessories", sortOrder: 14 },
  { name: "Leather Goods", slug: "leather-goods", sortOrder: 15 },
  { name: "Men's clothing & shoes", slug: "mens-clothing-shoes", sortOrder: 16 },
  { name: "Musical Instruments", slug: "musical-instruments", sortOrder: 17 },
  { name: "Pet Supplies", slug: "pet-supplies", sortOrder: 18 },
  { name: "Rentals", slug: "rentals", sortOrder: 19 },
  { name: "Sports & Outdoors", slug: "sports-outdoors", sortOrder: 20 },
  { name: "Timepieces", slug: "timepieces", sortOrder: 21 },
  { name: "Toys & Games", slug: "toys-games", sortOrder: 22 },
  { name: "Vehicles", slug: "vehicles", sortOrder: 23 },
  { name: "Women's clothing & shoes", slug: "womens-clothing-shoes", sortOrder: 24 },
] as const;

export const DEFAULT_MOTHER_SLUG_SET = new Set(
  DEFAULT_MARKETPLACE_MOTHER_CATEGORIES.map((c) => c.slug)
);

export const DEFAULT_MOTHER_NAME_BY_SLUG = new Map(
  DEFAULT_MARKETPLACE_MOTHER_CATEGORIES.map((c) => [c.slug, c.name])
);

export function isDefaultMotherCategory(cat: {
  slug?: string | null;
  isSystemDefault?: boolean | null;
  parentId?: string | null;
}): boolean {
  if (cat.isSystemDefault) return true;
  if (cat.parentId) return false;
  const slug = (cat.slug || "").trim().toLowerCase();
  return Boolean(slug && DEFAULT_MOTHER_SLUG_SET.has(slug));
}
