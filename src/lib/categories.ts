// Single source of truth for the three top-level storefront categories.
// Products store a fine-grained `category` string (e.g. "Faja", "Teas", "Nightwear");
// this file maps those into the customer-facing groups.
export type CategoryGroupId = "tea" | "shapewear" | "nightwear";

export interface CategoryGroup {
  id: CategoryGroupId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  emoji: string;
  /** tailwind gradient stops */
  gradient: string;
  subcategories: string[];
}

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    id: "tea",
    name: "Slimming Teas",
    shortName: "Teas",
    tagline: "Sip & Slim",
    description:
      "Detox, burn fat, control appetite and boost metabolism from within. Our best-selling herbal tea blends and combo packs.",
    emoji: "🍵",
    gradient: "linear-gradient(135deg,#16a34a 0%,#65a30d 50%,#ca8a04 100%)",
    subcategories: ["Teas", "Slimming Tea", "Detox Tea", "Tea Combo"],
  },
  {
    id: "shapewear",
    name: "Shapewear",
    shortName: "Shapewear",
    tagline: "Sculpt & Snatch",
    description:
      "Colombian fajas, tummy control tights, waist trainers and body shapers for instant curves and everyday support.",
    emoji: "👗",
    gradient: "linear-gradient(135deg,#f97316 0%,#fb923c 50%,#fbbf24 100%)",
    subcategories: [
      "Faja",
      "Tummy Control",
      "Shorts",
      "Wraps",
      "Waist Trainer",
      "Body Shaper",
    ],
  },
  {
    id: "nightwear",
    name: "Nightwear",
    shortName: "Nightwear",
    tagline: "New Collection",
    description:
      "Soft, flattering sleepwear, lingerie and lounge sets designed to make you feel confident day and night.",
    emoji: "🌙",
    gradient: "linear-gradient(135deg,#7c3aed 0%,#a855f7 50%,#ec4899 100%)",
    subcategories: ["Nightwear", "Sleepwear", "Lingerie", "Robes", "Pajamas"],
  },
];

const NIGHTWEAR_KEYWORDS = [
  "night",
  "sleep",
  "lingerie",
  "robe",
  "pajama",
  "pyjama",
  "babydoll",
  "nightgown",
  "loungewear",
  "bed",
];

export function getCategoryGroupId(category: string): CategoryGroupId {
  const c = (category || "").toLowerCase();
  if (NIGHTWEAR_KEYWORDS.some((k) => c.includes(k))) return "nightwear";
  if (c.includes("tea") || c.includes("detox") || c.includes("herbal"))
    return "tea";
  return "shapewear";
}

export function getCategoryGroup(category: string): CategoryGroup {
  const id = getCategoryGroupId(category);
  return CATEGORY_GROUPS.find((g) => g.id === id)!;
}

export function isInGroup(category: string, groupId: string): boolean {
  return getCategoryGroupId(category) === groupId;
}

/** Flat list of all subcategory names, grouped, for admin dropdowns. */
export const CATEGORY_OPTIONS = CATEGORY_GROUPS.map((g) => ({
  group: g.name,
  options: g.subcategories,
}));

/** URL for a category or subcategory page, e.g. `/shop/tea`, `/shop/faja`. */
export function categoryPath(nameOrGroupId: string): string {
  if (!nameOrGroupId || nameOrGroupId === "all") return "/shop";
  const s = nameOrGroupId
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `/shop/${s}`;
}

/**
 * Resolve the `:category` URL param for `/shop/:category` back into the
 * canonical category selection used by filters: a group id (`tea`,
 * `shapewear`, `nightwear`), a legacy subcategory name (e.g. `Faja`), or
 * `all` for `/shop`.
 */
export function resolveCategoryParam(param: string | undefined): string {
  if (!param) return "all";
  const needle = param.toLowerCase();
  const normalize = (v: string) =>
    v
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  for (const g of CATEGORY_GROUPS) {
    if (g.id === needle) return g.id;
    const sub = g.subcategories.find((s) => normalize(s) === needle);
    if (sub) return sub;
  }
  return "all";
}
