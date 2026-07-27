import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { Product } from "./types";

const COLLECTION = "slimfit_products";

let cachedProducts: Product[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60000; // 1 minute

export async function loadProducts(): Promise<Product[]> {
  const now = Date.now();
  if (cachedProducts && now - cacheTimestamp < CACHE_TTL) {
    return cachedProducts;
  }

  try {
    const q = query(collection(db, COLLECTION), orderBy("name"));
    const snap = await getDocs(q);
    const list: Product[] = [];
    snap.forEach((d) => {
      const data = d.data() as Omit<Product, "id">;
      list.push({ id: Number(d.id), ...data });
    });

    if (list.length > 0) {
      cachedProducts = list;
      cacheTimestamp = now;
    }

    return list;
  } catch (err) {
    console.error("Failed to load products from Firestore:", err);
    return cachedProducts || [];
  }
}

export async function getProductById(id: number): Promise<Product | null> {
  // Try cache first
  if (cachedProducts) {
    const found = cachedProducts.find((p) => p.id === id);
    if (found) return found;
  }

  try {
    const d = await getDoc(doc(db, COLLECTION, String(id)));
    if (d.exists()) {
      return { id: Number(d.id), ...(d.data() as Omit<Product, "id">) };
    }
  } catch (err) {
    console.error("Failed to load product:", err);
  }
  return null;
}

export function invalidateCache() {
  cachedProducts = null;
  cacheTimestamp = 0;
}