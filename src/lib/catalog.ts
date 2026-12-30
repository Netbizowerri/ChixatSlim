import type { Product } from "./types";
import { PRODUCT_DESCRIPTIONS } from "./descriptions";

/**
 * Default storefront catalog. Used to seed Firestore from the admin dashboard
 * and as an offline fallback so the storefront never renders empty when
 * Firebase env vars are missing or Firestore is unreachable.
 */
export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Colombian Faja",
    price: 60000,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
    colors: ["Black", "Skin"],
    images: [
      "https://i.ibb.co/FLmpGMSN/Whats-App-Image-2026-05-05-at-6-54-32-AM.jpg",
      "https://i.ibb.co/mCLcJKVD/Whats-App-Image-2026-05-05-at-6-54-32-AM-2.jpg",
      "https://i.ibb.co/pjN3xf89/Whats-App-Image-2026-05-05-at-6-54-31-AM-1.jpg",
      "https://i.ibb.co/67W4P0qm/Whats-App-Image-2026-05-05-at-6-54-32-AM-1.jpg",
    ],
    category: "Faja",
    badge: "Best Seller",
    description: PRODUCT_DESCRIPTIONS[1],
  },
  {
    id: 3,
    name: "Tummy Control Tight",
    price: 45000,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
    colors: ["Black"],
    images: [
      "https://i.ibb.co/99BySG7z/Whats-App-Image-2026-05-05-at-6-55-49-AM.jpg",
      "https://i.ibb.co/VYkvr28b/Whats-App-Image-2026-05-05-at-6-55-50-AM-1.jpg",
    ],
    category: "Tummy Control",
    badge: "Hot Deal",
    description: PRODUCT_DESCRIPTIONS[3],
  },
  {
    id: 4,
    name: "Tummy Control Tight Shorts",
    price: 45000,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
    colors: ["Black", "Skin"],
    images: [
      "https://i.ibb.co/CK09fHZ2/Whats-App-Image-2026-05-05-at-6-57-00-AM-3.jpg",
      "https://i.ibb.co/JWsbNbS7/Whats-App-Image-2026-05-05-at-6-57-00-AM-2.jpg",
    ],
    category: "Shorts",
    badge: "Popular",
    description: PRODUCT_DESCRIPTIONS[4],
  },
  {
    id: 5,
    name: "Tummy Wrap",
    price: 7000,
    sizes: [],
    colors: [],
    images: [
      "https://i.ibb.co/myp4QvRM/Whats-App-Image-2026-05-05-at-6-55-50-AM-2.jpg",
    ],
    category: "Wraps",
    badge: "",
    description: PRODUCT_DESCRIPTIONS[5],
  },
  {
    id: 6,
    name: "Tummy Compressing Waist Trainer",
    price: 40000,
    sizes: [],
    colors: [],
    images: [
      "https://i.ibb.co/JR1xjZmx/Whats-App-Image-2026-05-05-at-6-58-06-AM-1.jpg",
      "https://i.ibb.co/PG7JXsnC/Whats-App-Image-2026-05-05-at-6-58-06-AM.jpg",
    ],
    category: "Waist Trainer",
    badge: "Best Seller",
    description: PRODUCT_DESCRIPTIONS[6],
  },
  {
    id: 7,
    name: "Seamless Body Shaper Open Back",
    price: 30000,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
    colors: ["Black", "Skin"],
    images: [
      "https://i.ibb.co/QjdHVtqN/Whats-App-Image-2026-05-05-at-6-57-00-AM-4.jpg",
      "https://i.ibb.co/ZHJNhMtX/Whats-App-Image-2026-05-05-at-6-57-00-AM-5.jpg",
    ],
    category: "Body Shaper",
    badge: "Popular",
    description: PRODUCT_DESCRIPTIONS[7],
  },
  {
    id: 8,
    name: "Full Combo (4 Different Products)",
    price: 56000,
    sizes: [],
    colors: [],
    images: [
      "https://i.ibb.co/8gjKgGTd/Gemini-Generated-Image-rgmwfhrgmwfhrgmw-1.png",
    ],
    category: "Teas",
    badge: "Hot Deal",
    description: PRODUCT_DESCRIPTIONS[8],
  },
  {
    id: 9,
    name: "Seamless Body Shaper Closed Back",
    price: 30000,
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
    colors: ["Black"],
    images: [
      "https://i.ibb.co/mykXpXHM/Whats-App-Image-2026-05-05-at-6-59-22-AM.jpg",
      "https://i.ibb.co/8JxhJQnG/Whats-App-Image-2026-05-05-at-6-59-22-AM-1.jpg",
    ],
    category: "Body Shaper",
    badge: "",
    description: PRODUCT_DESCRIPTIONS[9],
  },
  {
    id: 10,
    name: "3 Product Combo",
    price: 46000,
    sizes: [],
    colors: [],
    images: [
      "https://i.ibb.co/tg5fBP6/Chixatslimfit-2.jpg",
      "https://i.ibb.co/NcMGLBFZ/Whats-App-Image-2026-05-05-at-6-59-23-AM.jpg",
    ],
    category: "Teas",
    badge: "Best Seller",
    description: PRODUCT_DESCRIPTIONS[10],
  },
];
