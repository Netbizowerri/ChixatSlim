import type { Product } from "./types";
import { getCategoryGroupId } from "./categories";
import { productPath } from "./slug";
import { SHIPPING_REGIONS } from "./shipping";

export interface AssistantProductCard {
  id: number;
  name: string;
  price: string;
  image: string;
  path: string;
  badge?: string;
}

export interface AssistantLink {
  label: string;
  href: string;
}

export interface AssistantReply {
  text: string;
  products?: AssistantProductCard[];
  links?: AssistantLink[];
  quickReplies?: string[];
}

const PHONE_DISPLAY = "+234 911 454 6210";
const PHONE_TEL = "tel:+2349114546210";
const EMAIL = "info@chixatslimfit.com";
const WHATSAPP = (message: string) =>
  `https://wa.me/2349114546210?text=${encodeURIComponent(message)}`;

const WELCOME_QUICK = [
  "Best sellers",
  "Slimming teas",
  "Delivery cost",
  "Track my order",
];

const WHATSAPP_LINK = (message: string): AssistantLink => ({
  label: "Chat on WhatsApp",
  href: WHATSAPP(message),
});
const CALL_LINK: AssistantLink = { label: `Call ${PHONE_DISPLAY}`, href: PHONE_TEL };

// ─── Text helpers ────────────────────────────────────────────────

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const escapeRe = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const hasTerm = (text: string, term: string) =>
  term.includes(" ") || term.includes("-")
    ? text.includes(term)
    : new RegExp(`\\b${escapeRe(term)}\\b`).test(text);

const hasAny = (text: string, terms: string[]) =>
  terms.some((term) => hasTerm(text, term));

const tokenize = (value: string) =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const STOP_WORDS = new Set([
  "a", "an", "the", "i", "im", "me", "my", "we", "you", "your", "it", "its",
  "is", "are", "am", "was", "were", "be", "been", "do", "does", "did",
  "can", "could", "would", "should", "will", "shall", "may", "might",
  "have", "has", "had", "want", "need", "like", "please", "pls",
  "get", "buy", "purchase", "order", "price", "prices", "cost", "costs",
  "how", "much", "what", "which", "who", "where", "when", "why",
  "and", "or", "but", "with", "for", "to", "of", "in", "on", "at", "by",
  "from", "about", "tell", "show", "find", "give", "recommend",
  "good", "best", "top", "more", "details", "detail", "info",
  "product", "products", "item", "items", "store", "website", "online",
  "there", "here", "this", "that", "these", "those", "available",
  "sell", "selling", "sold", "stock", "have", "got", "any", "some",
]);

const queryTokens = (text: string) =>
  tokenize(text).filter((t) => t.length > 0 && !STOP_WORDS.has(t));

const shortText = (value: string, max = 230) => {
  const t = (value || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastStop = Math.max(
    cut.lastIndexOf(". "),
    cut.lastIndexOf("! "),
    cut.lastIndexOf("? ")
  );
  if (lastStop > max * 0.5) return cut.slice(0, lastStop + 1);
  return cut.replace(/\s+\S*$/, "") + "…";
};

// ─── Product helpers ─────────────────────────────────────────────

type PriceFormatter = (n: number) => string;

const toCard = (p: Product, formatPrice: PriceFormatter): AssistantProductCard => ({
  id: p.id,
  name: p.name,
  price: formatPrice(p.price),
  image: p.images?.[0] || "",
  path: productPath(p),
  badge: p.badge || undefined,
});

const groupOf = (groupId: string, products: Product[]) =>
  products.filter((p) => getCategoryGroupId(p.category) === groupId);

const badgeRank = (p: Product) => {
  const b = (p.badge || "").toLowerCase();
  if (b.includes("best")) return 0;
  if (b.includes("hot")) return 1;
  if (b.includes("popular")) return 2;
  if (b.includes("new")) return 3;
  return 99;
};

const scoreProduct = (p: Product, qTokens: string[], fullText: string) => {
  const name = normalize(p.name);
  const nameTokens = new Set(tokenize(p.name));
  let score = 0;
  if (fullText.length >= 5 && name.includes(fullText)) score += 10;
  for (const qt of qTokens) {
    if (nameTokens.has(qt)) score += 2;
    else if (qt.length >= 4 && name.includes(qt)) score += 1.2;
  }
  return score;
};

// ─── Budget parsing ──────────────────────────────────────────────

const parseBudget = (text: string): number | null => {
  const kMatch = text.match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);

  const nairaMatch = text.match(/(?:₦|ngn|naira)\s*(\d[\d,]*(?:\.\d+)?)/);
  if (nairaMatch) {
    return Math.round(parseFloat(nairaMatch[1].replace(/,/g, "")));
  }

  const cueRe =
    /(?:under|below|less than|max|maximum|budget|around|about|with|for|have|spend|afford|upto|up to|within|<=|≤)\s*(?:₦\s*)?(\d[\d,]*(?:\.\d+)?)/g;
  for (const match of text.matchAll(cueRe)) {
    const n = parseFloat(match[1].replace(/,/g, ""));
    if (n >= 1000) return Math.round(n);
  }
  return null;
};

// ─── Category detection ──────────────────────────────────────────

const NIGHTWEAR_TERMS = [
  "nightwear", "night wear", "sleepwear", "sleep wear", "lingerie", "robe",
  "robes", "pajama", "pajamas", "pyjama", "pyjamas", "loungewear",
  "lounge wear", "night gown", "nightgown", "babydoll",
];
const TEA_TERMS = [
  "tea", "teas", "detox", "herbal", "slimming tea", "slimming teas",
  "slim tea", "fat burning", "fat burner", "fat buster", "green coffee",
  "apple cider", "gummies",
];
const SHAPEWEAR_TERMS = [
  "shapewear", "shape wear", "faja", "fajas", "waist trainer",
  "waist trainers", "waist cincher", "tummy control", "body shaper",
  "body shapers", "shaper", "shapers", "compression", "shorts", "wrap",
  "tight", "tights", "girdle",
];

const detectCategory = (text: string): "tea" | "shapewear" | "nightwear" | null => {
  if (hasAny(text, NIGHTWEAR_TERMS)) return "nightwear";
  if (hasAny(text, TEA_TERMS)) return "tea";
  if (hasAny(text, SHAPEWEAR_TERMS)) return "shapewear";
  return null;
};

// ─── Response builders ───────────────────────────────────────────

const greetingReply = (): AssistantReply => ({
  text:
    "Hi there 👋 I'm SlimFit Assist, your ChixatSlim shopping assistant.\n\nAsk me about slimming teas, shapewear, prices, delivery fees, payment options or your order — I'm here to help.",
  quickReplies: WELCOME_QUICK,
});

const helpReply = (): AssistantReply => ({
  text:
    "I can help you with:\n\n• Slimming teas, shapewear, nightwear and combos\n• Prices, sizes and personalised recommendations\n• Delivery fees for Nigeria and international orders\n• Payment options (Paystack & Pay on Delivery)\n• Tracking an existing order\n\nTry asking “best slimming tea”, “delivery to Lagos” or “what can I get under 40k”.",
  quickReplies: WELCOME_QUICK,
});

const humanReply = (): AssistantReply => ({
  text:
    `Of course — our customer care team is ready to help you personally.\n\n📞 Call or WhatsApp: ${PHONE_DISPLAY}\n✉️ Email: ${EMAIL}\n📍 Lagos, Nigeria\n\nTap below to chat with us on WhatsApp right now.`,
  links: [
    WHATSAPP_LINK("Hello ChixatSlim, I'd like to speak with a customer care agent."),
    CALL_LINK,
  ],
  quickReplies: ["Slimming teas", "Best sellers", "Delivery cost"],
});

const locationReply = (): AssistantReply => ({
  text:
    `We're based in Lagos, Nigeria 🇳🇬 and deliver nationwide across Nigeria plus internationally (USA, UK, Germany, France and more).\n\n📞 ${PHONE_DISPLAY}\n✉️ ${EMAIL}`,
  links: [
    WHATSAPP_LINK("Hello ChixatSlim, I have a question about your store location and delivery."),
    CALL_LINK,
  ],
  quickReplies: ["Delivery cost", "Talk to a human"],
});

const howToOrderReply = (): AssistantReply => ({
  text:
    "Ordering is easy 🛒\n\n1. Browse or search for a product and open its page.\n2. Choose your size/colour (if applicable) and tap Add to Cart.\n3. Open your Cart, tap Checkout and enter your delivery details.\n4. Choose Paystack (pay online) or Pay on Delivery, then confirm.\n\nWe'll contact you to confirm delivery once your order is placed.",
  links: [{ label: "Start shopping", href: "/shop" }],
  quickReplies: ["Slimming teas", "Shapewear", "Delivery cost"],
});

const paymentReply = (): AssistantReply => ({
  text:
    "💳 You can pay in two ways at checkout:\n\n• Paystack — secure online payment with card, bank transfer or USSD.\n• Pay on Delivery — order now and pay cash when your package arrives.\n\nAll online payments are processed securely by Paystack. We never ask for your card PIN or OTP.",
  quickReplies: ["How to order", "Delivery cost", "Talk to a human"],
});

const trackingReply = (): AssistantReply => ({
  text:
    `📦 Track your order at /track — just enter your order number and phone number to see the latest status.\n\nOr reach our team:\n📞 Call or WhatsApp: ${PHONE_DISPLAY}\n\nAfter you place an order, our team contacts you to confirm delivery. Tap below to message us on WhatsApp and we'll check your order right away.`,
  links: [
    { label: "Track My Order", href: "/track" },
    WHATSAPP_LINK("Hello ChixatSlim, I'd like to check the status of my order."),
    CALL_LINK,
  ],
  quickReplies: ["Delivery cost", "Payment options", "Talk to a human"],
});

const shippingLine = (id: string, formatPrice: PriceFormatter) => {
  const region = SHIPPING_REGIONS.find((r) => r.id === id);
  return region ? formatPrice(region.fee) : "";
};

const shippingReply = (text: string, formatPrice: PriceFormatter): AssistantReply => {
  const fee = (id: string) => shippingLine(id, formatPrice);
  const usa = ["usa", "u.s.a", "america", "united states", "new york", "houston", "texas", "maryland", "atlanta", "chicago", "california", "washington"];
  const uk = ["uk", "u.k", "united kingdom", "london", "england", "manchester", "birmingham", "scotland", "wales"];
  const germany = ["germany", "berlin", "munich", "frankfurt", "hamburg"];
  const france = ["france", "paris", "lyon", "marseille"];
  const otherIntl = ["international", "abroad", "overseas", "other country", "other countries", "another country", "canada", "ghana", "south africa", "kenya", "dubai", "uae", "europe", "asia", "australia", "ireland", "italy", "spain"];

  const genericFooter =
    "\n\nYour exact fee is calculated automatically at checkout once you select your region. Delivery time depends on your location — our team confirms the estimate when your order is placed.";

  const whatsapp = WHATSAPP_LINK("Hello ChixatSlim, I'd like to confirm the delivery fee to my location.");

  if (hasAny(text, usa)) {
    return {
      text: `🚚 Delivery to the USA is ${fee("usa")}.\n\nWe also deliver to:\n• UK — ${fee("uk")}\n• Germany — ${fee("germany")}\n• France — ${fee("france")}\n• Other countries — ${fee("other")}${genericFooter}`,
      links: [whatsapp],
      quickReplies: ["Payment options", "How to order", "Talk to a human"],
    };
  }
  if (hasAny(text, uk)) {
    return {
      text: `🚚 Delivery to the UK is ${fee("uk")}.\n\nWe also deliver to:\n• USA — ${fee("usa")}\n• Germany — ${fee("germany")}\n• France — ${fee("france")}\n• Other countries — ${fee("other")}${genericFooter}`,
      links: [whatsapp],
      quickReplies: ["Payment options", "How to order", "Talk to a human"],
    };
  }
  if (hasAny(text, germany)) {
    return {
      text: `🚚 Delivery to Germany is ${fee("germany")}.\n\nWe also deliver to:\n• USA — ${fee("usa")}\n• UK — ${fee("uk")}\n• France — ${fee("france")}\n• Other countries — ${fee("other")}${genericFooter}`,
      links: [whatsapp],
      quickReplies: ["Payment options", "How to order", "Talk to a human"],
    };
  }
  if (hasAny(text, france)) {
    return {
      text: `🚚 Delivery to France is ${fee("france")}.\n\nWe also deliver to:\n• USA — ${fee("usa")}\n• UK — ${fee("uk")}\n• Germany — ${fee("germany")}\n• Other countries — ${fee("other")}${genericFooter}`,
      links: [whatsapp],
      quickReplies: ["Payment options", "How to order", "Talk to a human"],
    };
  }
  if (hasAny(text, otherIntl)) {
    return {
      text: `🌍 International delivery:\n• USA — ${fee("usa")}\n• UK — ${fee("uk")}\n• Germany — ${fee("germany")}\n• France — ${fee("france")}\n• Any other country — ${fee("other")}\n\n🇳🇬 Within Nigeria: West ${fee("west")} · North ${fee("north")} · East ${fee("east")} · Middle Belt ${fee("middle-belt")}${genericFooter}`,
      links: [whatsapp],
      quickReplies: ["Payment options", "How to order", "Talk to a human"],
    };
  }

  const nigeriaBlock = `🇳🇬 Nigeria:\n• West — ${fee("west")}\n• North — ${fee("north")}\n• East — ${fee("east")}\n• Middle Belt — ${fee("middle-belt")}`;
  const intlBlock = `🌍 International:\n• USA — ${fee("usa")}\n• UK — ${fee("uk")}\n• Germany — ${fee("germany")}\n• France — ${fee("france")}\n• Other countries — ${fee("other")}`;

  return {
    text: `🚚 Delivery fees depend on your location:\n\n${nigeriaBlock}\n\n${intlBlock}${genericFooter}`,
    links: [whatsapp],
    quickReplies: ["Payment options", "How to order", "Talk to a human"],
  };
};

const nightwearEmptyReply = (): AssistantReply => ({
  text:
    "Our Nightwear collection doesn't have pieces listed on the website right now. Our customer care team can let you know what's available to order — just message us on WhatsApp. Meanwhile, our Slimming Teas and Shapewear are ready to shop 💚",
  links: [
    { label: "Shop Slimming Teas", href: "/shop/tea" },
    { label: "Shop Shapewear", href: "/shop/shapewear" },
  ],
  quickReplies: WELCOME_QUICK,
});

const sizeReply = (products: Product[]): AssistantReply => {
  const shapewear = groupOf("shapewear", products);
  const sizeSet = new Set<string>();
  shapewear.forEach((p) => (p.sizes || []).forEach((s) => sizeSet.add(s)));
  const order = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];
  const sorted = [...sizeSet].sort((a, b) => {
    const ia = order.indexOf(a.toUpperCase());
    const ib = order.indexOf(b.toUpperCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const sizeLine =
    sorted.length > 0 ? sorted.join(", ") : "XS to 5XL";
  return {
    text:
      `📏 Our shapewear sizes available online include: ${sizeLine}. Each product page lists the exact sizes and colours for that style.\n\nTeas, wraps and combos are one-size / standard. If you're between sizes, send us your waist and hip measurements on WhatsApp and we'll recommend the best fit.`,
    links: [
      WHATSAPP_LINK("Hello ChixatSlim, please help me choose the right size. My measurements are:"),
    ],
    quickReplies: ["Colombian Faja", "Waist trainer", "Delivery cost"],
  };
};

const returnsReply = (): AssistantReply => ({
  text:
    "We're sorry to hear there's an issue with your order. For returns, exchanges, damaged or wrong items, please contact our customer care team as soon as possible with your order details (and photos if an item arrived damaged). They'll guide you through the next steps.",
  links: [
    WHATSAPP_LINK("Hello ChixatSlim, I need help with a return/exchange for my order."),
    CALL_LINK,
  ],
  quickReplies: ["Talk to a human"],
});

const combosReply = (products: Product[], formatPrice: PriceFormatter): AssistantReply => {
  const combos = groupOf("tea", products).filter((p) => /combo/i.test(p.name));
  if (combos.length === 0) return fallbackReply();
  return {
    text:
      "Our Slimming Tea combos are built for different goals and budgets — from a simple starter pair to the complete 4-product kit. Tap any combo below for the full details and to order:",
    products: combos.map((p) => toCard(p, formatPrice)),
    links: [{ label: "View all Slimming Teas", href: "/shop/tea" }],
    quickReplies: ["Best sellers", "Delivery cost", "Talk to a human"],
  };
};

const bestSellersReply = (
  text: string,
  products: Product[],
  formatPrice: PriceFormatter
): AssistantReply => {
  const cat = detectCategory(text);
  const pool = cat ? groupOf(cat, products) : products;
  const withBadge = pool.filter((p) => (p.badge || "").trim().length > 0);
  const picks = (withBadge.length > 0 ? withBadge : pool)
    .slice()
    .sort((a, b) => badgeRank(a) - badgeRank(b))
    .slice(0, 4);
  if (picks.length === 0) return fallbackReply();
  const scope =
    cat === "tea" ? "slimming tea " : cat === "shapewear" ? "shapewear " : cat === "nightwear" ? "nightwear " : "";
  return {
    text: `Our best-selling ${scope}picks right now — loved by customers and easy to order:\n\nTap any product to view full details, sizes and photos.`,
    products: picks.map((p) => toCard(p, formatPrice)),
    links: [{ label: "Browse all products", href: "/shop" }],
    quickReplies: ["Slimming teas", "Shapewear", "Delivery cost"],
  };
};

const goalReply = (
  text: string,
  products: Product[],
  formatPrice: PriceFormatter
): AssistantReply => {
  const teas = groupOf("tea", products);
  const shapewear = groupOf("shapewear", products);
  const featureTea =
    teas.find((p) => /full combo/i.test(p.name)) ||
    teas.slice().sort((a, b) => badgeRank(a) - badgeRank(b))[0] ||
    teas[0];
  const featureShape =
    shapewear.slice().sort((a, b) => badgeRank(a) - badgeRank(b))[0] ||
    shapewear[0];

  const recovery = hasAny(text, ["surgery", "post surgery", "post-op", "post op", "postpartum", "post partum", "csection", "c section", "recovery"]);
  const recoveryShape =
    shapewear.find((p) => /sport/i.test(p.name)) || featureShape;

  const picks = [featureTea, recovery ? recoveryShape : featureShape].filter(
    (p): p is Product => Boolean(p)
  );
  if (picks.length === 0) return fallbackReply();

  const intro = recovery
    ? "For post-surgery, postpartum or recovery support, our team usually recommends:"
    : "For lasting results, most customers pair a slimming tea combo with shapewear — one works from within, the other gives instant shape:";
  const bullets: string[] = [];
  if (featureTea) {
    bullets.push(
      `• From within: ${featureTea.name} (${formatPrice(featureTea.price)}) supports detox, fat burning and appetite control.`
    );
  }
  if (recovery && recoveryShape) {
    bullets.push(
      `• Recovery support: ${recoveryShape.name} (${formatPrice(recoveryShape.price)}) is designed for comfortable compression and post-surgery recovery.`
    );
  } else if (featureShape) {
    bullets.push(
      `• Instant shape: ${featureShape.name} (${formatPrice(featureShape.price)}) smooths your tummy, waist and hips under any outfit.`
    );
  }
  return {
    text: `${intro}\n\n${bullets.join("\n")}\n\nTap a product below to see sizes, colours and full details.`,
    products: picks.map((p) => toCard(p, formatPrice)),
    links: [{ label: "Shop all products", href: "/shop" }],
    quickReplies: ["2 Product Combo", "3 Product Combo", "Delivery cost"],
  };
};

const budgetReply = (
  text: string,
  budget: number | null,
  products: Product[],
  formatPrice: PriceFormatter
): AssistantReply => {
  const cat = detectCategory(text);
  const pool = cat ? groupOf(cat, products) : products;
  if (pool.length === 0) return fallbackReply();
  const plural =
    cat === "tea"
      ? "slimming teas"
      : cat === "shapewear"
        ? "shapewear pieces"
        : cat === "nightwear"
          ? "nightwear pieces"
          : "products";
  const singular =
    cat === "tea"
      ? "slimming tea"
      : cat === "shapewear"
        ? "shapewear piece"
        : cat === "nightwear"
          ? "nightwear piece"
          : "product";

  const budgetQuick = ["Delivery cost", "Payment options", "Talk to a human"];

  // If the shopper named a specific product, prefer it over a generic list.
  const tokens = queryTokens(text);
  const scored = pool
    .map((p) => ({ p, score: scoreProduct(p, tokens, text) }))
    .sort((a, b) => b.score - a.score);
  const topProduct = scored[0]?.score ?? 0;
  if (topProduct >= 3.5) {
    const matched = scored
      .filter((s) => s.score >= Math.max(3.5, topProduct * 0.7))
      .map((s) => s.p);
    if (budget == null) {
      if (matched.length === 1) return productDetailReply(matched[0], formatPrice);
      return {
        text: `I found ${matched.length} matching products for you:\n\nTap any product to see full details and order:`,
        products: matched.map((p) => toCard(p, formatPrice)),
        links: [{ label: "Browse all products", href: "/shop" }],
        quickReplies: budgetQuick,
      };
    }
    const fits = matched.filter((p) => p.price <= budget);
    if (matched.length === 1 && fits.length === 1) {
      return productDetailReply(matched[0], formatPrice);
    }
    if (fits.length > 0) {
      return {
        text: `Good news — ${fits.length === 1 ? "this matches" : "these match"} your ${formatPrice(budget)} budget:\n\nTap any product to see full details and order.`,
        products: fits.slice(0, 4).map((p) => toCard(p, formatPrice)),
        links: [{ label: "Browse all products", href: "/shop" }],
        quickReplies: budgetQuick,
      };
    }
    const priceLine = matched
      .slice(0, 2)
      .map((p) => `${p.name} is ${formatPrice(p.price)}`)
      .join(" and ");
    const alternatives = pool
      .filter((p) => p.price <= budget)
      .sort((a, b) => b.price - a.price)
      .slice(0, 4);
    if (alternatives.length > 0) {
      return {
        text: `${priceLine} — above your ${formatPrice(budget)} budget.\n\nHere are options that fit ${formatPrice(budget)}:`,
        products: alternatives.map((p) => toCard(p, formatPrice)),
        links: [{ label: "Browse all products", href: "/shop" }],
        quickReplies: budgetQuick,
      };
    }
    const cheapest = pool.slice().sort((a, b) => a.price - b.price).slice(0, 2);
    return {
      text: `${priceLine} — above your ${formatPrice(budget)} budget. Our lowest-priced ${singular} is ${cheapest[0].name} at ${formatPrice(cheapest[0].price)}.`,
      products: cheapest.map((p) => toCard(p, formatPrice)),
      links: [{ label: "Browse all products", href: "/shop" }],
      quickReplies: budgetQuick,
    };
  }

  if (budget != null) {
    const within = pool
      .filter((p) => p.price <= budget)
      .sort((a, b) => b.price - a.price)
      .slice(0, 4);
    if (within.length > 0) {
      return {
        text: `With a budget of ${formatPrice(budget)}, here's what you can get${cat ? ` in ${plural}` : ""}:\n\nTap any product to see full details and order.`,
        products: within.map((p) => toCard(p, formatPrice)),
        links: [{ label: "Browse all products", href: "/shop" }],
        quickReplies: budgetQuick,
      };
    }
    const cheapest = pool.slice().sort((a, b) => a.price - b.price).slice(0, 2);
    return {
      text: `Our lowest-priced ${singular} is ${cheapest[0].name} at ${formatPrice(cheapest[0].price)}, which is slightly above ${formatPrice(budget)}. ${
        cheapest.length > 1 ? "Here are the closest options:" : "Here is the closest option:"
      }`,
      products: cheapest.map((p) => toCard(p, formatPrice)),
      links: [{ label: "Browse all products", href: "/shop" }],
      quickReplies: budgetQuick,
    };
  }

  const cheapest = pool
    .slice()
    .sort((a, b) => a.price - b.price)
    .slice(0, 3);
  return {
    text: `Here are our most affordable picks${cat ? ` in ${plural}` : ""}:`,
    products: cheapest.map((p) => toCard(p, formatPrice)),
    links: [{ label: "Browse all products", href: "/shop" }],
    quickReplies: budgetQuick,
  };
};

const categoryReply = (
  cat: "tea" | "shapewear" | "nightwear",
  products: Product[],
  formatPrice: PriceFormatter
): AssistantReply => {
  const list = groupOf(cat, products);
  if (list.length === 0) {
    if (cat === "nightwear") return nightwearEmptyReply();
    return fallbackReply();
  }

  if (cat === "tea") {
    return {
      text:
        "Here are our Slimming Teas — our signature range 🍵\n\nTap any tea to see full details and order:",
      products: list.slice(0, 5).map((p) => toCard(p, formatPrice)),
      links: [{ label: "Shop all Slimming Teas", href: "/shop/tea" }],
      quickReplies: ["2 Product Combo", "3 Product Combo", "Full Combo", "Delivery cost"],
    };
  }

  if (cat === "shapewear") {
    const sorted = list.slice().sort((a, b) => badgeRank(a) - badgeRank(b));
    return {
      text: `We have ${list.length} shapewear pieces — here are some favourites:\n\nTap any product for sizes, colours and full details.`,
      products: sorted.slice(0, 4).map((p) => toCard(p, formatPrice)),
      links: [{ label: "Shop all Shapewear", href: "/shop/shapewear" }],
      quickReplies: ["Colombian Faja", "Waist trainer", "Delivery cost", "Talk to a human"],
    };
  }

  return {
    text: "Here's our Nightwear collection 🌙\n\nTap any piece to see details and order:",
    products: list.slice(0, 4).map((p) => toCard(p, formatPrice)),
    links: [{ label: "Shop all Nightwear", href: "/shop/nightwear" }],
    quickReplies: WELCOME_QUICK,
  };
};

const productDetailReply = (p: Product, formatPrice: PriceFormatter): AssistantReply => {
  const lines = [`${p.name} — ${formatPrice(p.price)}`];
  if (p.badge) lines.push(`🏷️ ${p.badge}`);
  const desc = shortText(p.description || "");
  if (desc) lines.push("", desc);
  if (p.sizes?.length) lines.push("", `Sizes: ${p.sizes.join(", ")}`);
  if (p.colors?.length) lines.push(`Colours: ${p.colors.join(", ")}`);
  lines.push("", "Tap the product card below to view photos and order.");
  return {
    text: lines.join("\n"),
    products: [toCard(p, formatPrice)],
    quickReplies: ["Delivery cost", "Payment options", "Best sellers"],
  };
};

const fallbackReply = (): AssistantReply => ({
  text:
    "I'm not quite sure about that one 🤔\n\nI can help you with slimming teas, shapewear, combos, prices, sizes, delivery fees, payment options and tracking an order. Try asking:\n\n• “Best slimming tea for belly fat”\n• “What can I get under 40k?”\n• “Delivery to Lagos”\n\nOr message our customer care team on WhatsApp and a human will assist you right away.",
  links: [
    WHATSAPP_LINK("Hello ChixatSlim, I have a question."),
    CALL_LINK,
  ],
  quickReplies: WELCOME_QUICK,
});

// ─── Main entry point ────────────────────────────────────────────

export function getAssistantReply(
  rawQuery: string,
  products: Product[],
  formatPrice: PriceFormatter
): AssistantReply {
  const text = normalize(rawQuery);
  if (!text) return greetingReply();

  // Small talk
  if (
    /^(hi|hello|hey|hiya|howdy|yo|good (morning|afternoon|evening|day))\b/.test(text) &&
    text.length <= 32
  ) {
    return greetingReply();
  }
  if (/^(thanks|thank you|thank u|thx|great thanks|nice|awesome|perfect|wonderful)\b/.test(text) && text.length <= 32) {
    return {
      text: "You're welcome 😊 Is there anything else I can help you with?",
      quickReplies: WELCOME_QUICK,
    };
  }
  if (/^(bye|goodbye|see you|good night|goodnight|later)\b/.test(text) && text.length <= 32) {
    return { text: "Take care and stay glowing ✨ We're here whenever you need us." };
  }

  // Help / capabilities
  if (
    hasAny(text, [
      "what can you do", "how can you help", "what can i ask", "your features",
      "what do you know", "menu", "what do you sell", "what do you have",
    ]) ||
    /^help\b/.test(text)
  ) {
    return helpReply();
  }

  // Human hand-off
  if (
    hasAny(text, [
      "human", "agent", "real person", "customer care", "customer service",
      "representative", "staff", "speak to", "talk to a person", "talk to someone",
      "call", "phone number", "phone", "whatsapp", "contact", "complain",
      "complaint", "talk to someone", "speak with someone", "speak to someone",
    ])
  ) {
    return humanReply();
  }

  // How to order / checkout
  if (
    hasAny(text, [
      "how do i order", "how to order", "how can i order", "how do i buy",
      "how to buy", "how can i buy", "place an order", "placing an order",
      "make an order", "how does ordering work", "how do i place",
      "how do i checkout", "how to checkout", "how do i check out",
    ])
  ) {
    return howToOrderReply();
  }

  // Payment
  if (
    hasAny(text, [
      "pay on delivery", "paystack", "payment", "payments", "pay with",
      "how do i pay", "how to pay", "can i pay", "card", "transfer",
      "bank transfer", "cash", "pos", "debit card", "credit card", "ussd",
      "installment", "instalment", "pay later",
    ])
  ) {
    return paymentReply();
  }

  // Order tracking
  if (
    hasAny(text, [
      "track", "tracking", "where is my order", "order status", "my order",
      "delivery status", "order update", "has my order", "have my order",
      "when will my order", "when will it arrive", "when will i get my order",
      "check my order",
    ])
  ) {
    return trackingReply();
  }

  // Store location
  if (
    hasAny(text, [
      "where are you", "where is your office", "located", "location",
      "address", "based in", "office",
    ])
  ) {
    return locationReply();
  }

  // Shipping / delivery (payment-on-delivery already handled above)
  if (
    hasAny(text, [
      "deliver", "delivery", "deliveries", "shipping", "ship", "shipped",
      "dispatch", "courier", "waybill", "logistics", "freight", "send to",
      "how long does it take", "how long to get",
    ])
  ) {
    return shippingReply(text, formatPrice);
  }

  // Sizing
  if (hasAny(text, ["size", "sizes", "sizing", "fit", "fits", "measurement", "measurements"])) {
    return sizeReply(products);
  }

  // Returns / refunds / damaged items
  if (
    hasAny(text, [
      "return", "returns", "refund", "refunds", "exchange", "damaged",
      "wrong item", "wrong product", "broken", "missing item", "missing",
    ])
  ) {
    return returnsReply();
  }

  // Budget / affordability
  const budget = parseBudget(text);
  const cheapIntent = hasAny(text, [
    "cheap", "cheapest", "affordable", "lowest price", "budget", "inexpensive",
  ]);
  if (budget != null || cheapIntent) {
    return budgetReply(text, budget, products, formatPrice);
  }

  // Strong product match (product name mentioned)
  const tokens = queryTokens(text);
  const scored = products
    .map((p) => ({ p, score: scoreProduct(p, tokens, text) }))
    .sort((a, b) => b.score - a.score);
  const top = scored[0]?.score ?? 0;
  if (top >= 3.5) {
    const threshold = Math.max(3.5, top * 0.7);
    const matched = scored
      .filter((s) => s.score >= threshold)
      .slice(0, 4)
      .map((s) => s.p);
    if (matched.length === 1) {
      return productDetailReply(matched[0], formatPrice);
    }
    return {
      text: `I found ${matched.length} matching products for you:\n\nTap any product to see full details and order:`,
      products: matched.map((p) => toCard(p, formatPrice)),
      links: [{ label: "Browse all products", href: "/shop" }],
      quickReplies: ["Delivery cost", "Payment options", "Best sellers"],
    };
  }

  // Best sellers / popular
  if (
    hasAny(text, [
      "best seller", "best sellers", "bestseller", "bestsellers",
      "best-selling", "best selling", "popular", "top rated", "top-rated",
      "most popular", "trending", "hot deal", "hot deals",
    ])
  ) {
    return bestSellersReply(text, products, formatPrice);
  }

  // Combos / bundles
  if (hasAny(text, ["combo", "combos", "bundle", "bundles", "pack", "packs"])) {
    return combosReply(products, formatPrice);
  }

  // Category browsing
  const cat = detectCategory(text);
  if (cat) {
    return categoryReply(cat, products, formatPrice);
  }

  // Goal-based recommendations
  if (
    hasAny(text, [
      "belly", "tummy", "waist", "weight", "lose", "loss", "slim",
      "slimming", "bloated", "bloating", "flat", "postpartum", "post partum",
      "surgery", "post surgery", "post-op", "curvy", "curves", "snatch",
      "snatched", "shape", "toned", "diet", "inch", "inches", "kg",
      "dress size", "size down", "recovery", "transform", "transformation",
    ])
  ) {
    return goalReply(text, products, formatPrice);
  }

  // Weak product match — still show anything relevant
  if (top >= 2) {
    const matched = scored
      .filter((s) => s.score >= Math.max(2, top * 0.7))
      .slice(0, 4)
      .map((s) => s.p);
    return {
      text: `Here's what I found for “${rawQuery.trim()}”:\n\nTap any product to view full details and order:`,
      products: matched.map((p) => toCard(p, formatPrice)),
      links: [{ label: "Browse all products", href: "/shop" }],
      quickReplies: ["Delivery cost", "Payment options", "Talk to a human"],
    };
  }

  return fallbackReply();
}

export const initialAssistantMessage = (): AssistantReply => greetingReply();

export const assistantQuickReplies = WELCOME_QUICK;
