import type { Product } from "./types";

/** Lowercase, accent-stripped, hyphenated URL slug. */
export function slugify(text: string): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Canonical, SEO-friendly slug for a product (name-based, id fallback). */
export function productSlug(product: Pick<Product, "id" | "name">): string {
  const base = slugify(product.name);
  return base || String(product.id);
}

/** Canonical product page path, e.g. `/products/colombian-faja`. */
export function productPath(product: Pick<Product, "id" | "name">): string {
  return `/products/${productSlug(product)}`;
}

/** Resolve a `:slug` URL param to a product. Accepts slug or numeric id. */
export function findProductBySlug(
  products: Product[],
  slug: string | undefined
): Product | undefined {
  if (!slug) return undefined;
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // keep raw slug if malformed
  }
  const needle = decoded.toLowerCase();
  return (
    products.find((p) => productSlug(p) === needle) ||
    products.find((p) => String(p.id) === needle)
  );
}
