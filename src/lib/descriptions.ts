import type { Product } from "./types";

/**
 * Full storefront descriptions for the live catalog.
 *
 * Firestore currently holds very short one-liners for most products. The
 * storefront layers these richer descriptions on top (see
 * `resolveProductDescription`) so every product page reads well without
 * requiring an authenticated admin write. If an admin later saves a longer
 * description in Firestore (190+ characters), that edit is respected.
 */
export const PRODUCT_DESCRIPTIONS: Record<number, string> = {
  1: "Premium Colombian shapewear engineered for maximum waist control and all-over body sculpting. Reinforced compression panels smooth the tummy, waist and hips, while breathable fabric and flexible boning keep you comfortable through long hours of wear. The ideal confidence boost under dresses, office wear and special occasions — available in Black and Skin, sizes XS to 5XL.",
  2: "Athletic-inspired Colombian faja built for movement, support and everyday shaping. Enhanced mobility panels and firm compression flatten the tummy and define your waist without restricting your workout, and it's also ideal for post-surgery recovery or all-day wear. Breathable, flexible and available in Black and Skin, sizes XS to 5XL.",
  3: "High-waist tummy control tight with targeted abdominal compression for an instantly smoother midsection. Its seamless, no-roll design stays in place all day, shaping your waist and hips under dresses, skirts and trousers. Slimming comfort from morning to night — sizes XS to 5XL in Black.",
  4: "Tummy control compression shorts with extended thigh coverage for a sleek, streamlined silhouette under skirts and dresses. A non-slip silicone grip keeps them firmly in place without riding up, while firm compression smooths your tummy, hips and thighs. Everyday shaping comfort — sizes XS to 5XL in Black and Skin.",
  5: "Flexible tummy wrap for targeted compression wherever you need it. Lightweight and adjustable, it flattens and smooths the midsection comfortably under any outfit — perfect for daily wear around the house, at work or after a meal. One size, easy to wrap and adjust for a personalised fit.",
  6: "Advanced waist trainer with dual-layer compression and flexible steel boning for visible waist reduction and better posture support. The firm, contoured fit cinches your midsection while staying comfortable for daily wear, making it a must-have for workouts, events and long-term shaping.",
  7: "Seamless open-back body shaper for truly invisible sculpting under backless, low-cut and fitted outfits. Smooth, breathable fabric hugs your body from bust to thigh, flattening the tummy and smoothing the waist, hips and back with no visible lines. Available in Black and Skin, sizes XS to 5XL.",
  8: "The complete ChixatSlim wellness journey in one bundle: 30 Days Detox, Fat Burning Tea, Fat Buster and Apple Cider Vinegar Gummies. Together they support natural detox, boosted metabolism, appetite control and everyday cleansing — everything you need to lose weight from within and keep it off. Best value for serious results.",
  9: "Full-coverage seamless body shaper with integrated compression for a flawless, polished silhouette. It smooths from bust to thigh, tames the tummy and defines the waist under dresses, workwear and fitted outfits — all with soft, breathable fabric that feels invisible on. Available in Black, sizes XS to 5XL.",
  10: "Three of our best-selling slimming essentials in one value pack: Fat Burning Tea, Fat Buster and 30 Days Detox. Sip your way to a lighter, more energised body as the blend supports detox, metabolism and appetite control — an easy starter plan for your transformation.",
  11: "Start your slimming journey with the perfect pair: Fat Buster with green coffee beans to help control hunger and boost metabolism, plus 30 Days Detox — a natural detoxifying tea for healthy weight loss. Two simple daily rituals, one noticeable transformation.",
  12: "Designed to keep your results going strong: Apple Cider Vinegar Gummies (1000mg with pomegranate & beet), Fat Burning Tea and Fat Buster. Together they support continued fat loss, detox and appetite control, so returning customers can stay on track and keep building on their progress.",
};

const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const DESCRIPTIONS_BY_NAME: Record<string, string> = {
  "colombian faja classic": PRODUCT_DESCRIPTIONS[1],
  "colombian faja sport": PRODUCT_DESCRIPTIONS[2],
  "colombian faja": PRODUCT_DESCRIPTIONS[1],
  "tummy control tight": PRODUCT_DESCRIPTIONS[3],
  "tummy control tight shorts": PRODUCT_DESCRIPTIONS[4],
  "tummy wrap": PRODUCT_DESCRIPTIONS[5],
  "tummy compressing waist trainer": PRODUCT_DESCRIPTIONS[6],
  "seamless body shaper open back": PRODUCT_DESCRIPTIONS[7],
  "full combo 4 different products": PRODUCT_DESCRIPTIONS[8],
  "seamless body shaper closed back": PRODUCT_DESCRIPTIONS[9],
  "3 product combo": PRODUCT_DESCRIPTIONS[10],
  "2 product combo": PRODUCT_DESCRIPTIONS[11],
  "returning customers combo": PRODUCT_DESCRIPTIONS[12],
};

/** True when the stored copy is one of the original short one-liners. */
function isShortLegacyCopy(text: string): boolean {
  return text.trim().length < 190;
}

/**
 * Resolve the best description for a product: use the richer local copy when
 * Firestore only has a short legacy line (or no description at all), and keep
 * longer admin-authored descriptions untouched.
 */
export function resolveProductDescription(
  product: Pick<Product, "id" | "name" | "description">
): string {
  const current = (product.description || "").trim();
  const detailed =
    PRODUCT_DESCRIPTIONS[product.id] ??
    DESCRIPTIONS_BY_NAME[normalizeName(product.name || "")];
  if (!detailed) return product.description || "";
  if (current && !isShortLegacyCopy(current)) return product.description;
  return detailed;
}

/** Apply description enrichment to a product object (non-mutating). */
export function withEnrichedDescription(product: Product): Product {
  const description = resolveProductDescription(product);
  return description === product.description
    ? product
    : { ...product, description };
}
