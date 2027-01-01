import { getShippingRegion } from "../src/lib/shipping.js";
import { getDb } from "./_lib/firebaseAdmin.js";

interface OrderItemInput {
  productId: number | string;
  size: string;
  color: string;
  quantity: number;
}

interface OrderRequest {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  region: string;
  paymentMethod: "paystack" | "delivery";
  items: OrderItemInput[];
}

interface ValidatedItem {
  productId: string;
  productName: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  subtotal: number;
}

interface OrderTotals {
  subtotal: number;
  shippingFee: number;
  total: number;
}

const ORDERS_COLLECTION = "slimfit_orders";
const PRODUCTS_COLLECTION = "slimfit_products";
const ORDER_NUMBER_PREFIX = "CHX-";
const ORDER_NUMBER_LENGTH = 8;

const MAX_ITEMS = 30;
const MAX_QUANTITY = 20;

const MAX_NAME_LEN = 100;
const MAX_PHONE_LEN = 50;
const MAX_EMAIL_LEN = 200;
const MAX_ADDRESS_LEN = 200;
const MAX_CITY_LEN = 100;
const MAX_STATE_LEN = 100;
const MAX_SIZE_LEN = 20;
const MAX_COLOR_LEN = 20;

function json(status: number, body: unknown, res: any): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);
  return digits;
}

function generateOrderNumber(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < ORDER_NUMBER_LENGTH; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${ORDER_NUMBER_PREFIX}${result}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRequest(body: any): { error: string } | OrderRequest {
  if (!body || typeof body !== "object") {
    return { error: "Request body is required." };
  }

  const { name, phone, email, address, city, state, region, paymentMethod, items } = body;

  if (typeof name !== "string" || !name.trim()) {
    return { error: "name is required." };
  }
  if (name.trim().length > MAX_NAME_LEN) {
    return { error: `name must be at most ${MAX_NAME_LEN} characters.` };
  }
  if (typeof phone !== "string" || !phone.trim()) {
    return { error: "phone is required." };
  }
  if (phone.trim().length > MAX_PHONE_LEN) {
    return { error: `phone must be at most ${MAX_PHONE_LEN} characters.` };
  }
  if (email !== undefined && email !== null && email !== "" && !isValidEmail(email)) {
    return { error: "email must be a valid email address." };
  }
  if (email && email.trim().length > MAX_EMAIL_LEN) {
    return { error: `email must be at most ${MAX_EMAIL_LEN} characters.` };
  }
  if (typeof address !== "string" || !address.trim()) {
    return { error: "address is required." };
  }
  if (address.trim().length > MAX_ADDRESS_LEN) {
    return { error: `address must be at most ${MAX_ADDRESS_LEN} characters.` };
  }
  if (typeof city !== "string" || !city.trim()) {
    return { error: "city is required." };
  }
  if (city.trim().length > MAX_CITY_LEN) {
    return { error: `city must be at most ${MAX_CITY_LEN} characters.` };
  }
  if (typeof state !== "string" || !state.trim()) {
    return { error: "state is required." };
  }
  if (state.trim().length > MAX_STATE_LEN) {
    return { error: `state must be at most ${MAX_STATE_LEN} characters.` };
  }
  if (typeof region !== "string" || !region.trim()) {
    return { error: "region is required." };
  }
  if (!getShippingRegion(region)) {
    return { error: "Invalid delivery region." };
  }
  if (paymentMethod !== "paystack" && paymentMethod !== "delivery") {
    return { error: 'paymentMethod must be "paystack" or "delivery".' };
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { error: "items must be a non-empty array." };
  }

  return {
    name: name.trim(),
    phone: phone.trim(),
    email: email ? email.trim() : undefined,
    address: address.trim(),
    city: city.trim(),
    state: state.trim(),
    region: region.trim(),
    paymentMethod,
    items,
  };
}

function validateItems(items: OrderItemInput[]): { error: string } | { items: ValidatedItem[]; totals: OrderTotals } {
  if (items.length > MAX_ITEMS) {
    return { error: `items must contain at most ${MAX_ITEMS} items.` };
  }

  const validated: ValidatedItem[] = [];

  for (const item of items) {
    if (
      item == null ||
      typeof item.productId === "undefined" ||
      typeof item.size !== "string" ||
      !item.size.trim() ||
      item.size.trim().length > MAX_SIZE_LEN ||
      typeof item.color !== "string" ||
      !item.color.trim() ||
      item.color.trim().length > MAX_COLOR_LEN ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_QUANTITY
    ) {
      return { error: "Each item must have productId, size, color and a positive integer quantity." };
    }

    validated.push({
      productId: String(item.productId),
      productName: "",
      price: 0,
      size: item.size.trim(),
      color: item.color.trim(),
      quantity: item.quantity,
      subtotal: 0,
    });
  }

  return { items: validated, totals: { subtotal: 0, shippingFee: 0, total: 0 } };
}

async function readProductPrices(db: any, productIds: string[]): Promise<Map<string, { name: string; price: number; sizes: string[]; colors: string[] }>> {
  const map = new Map<string, { name: string; price: number; sizes: string[]; colors: string[] }>();
  await Promise.all(
    productIds.map(async (id) => {
      try {
        const docSnap = await db.collection(PRODUCTS_COLLECTION).doc(id).get();
        if (docSnap.exists) {
          const data = docSnap.data() || {};
          map.set(id, {
            name: typeof data.name === "string" ? data.name : `Product ${id}`,
            price: typeof data.price === "number" ? data.price : 0,
            sizes: Array.isArray(data.sizes) ? data.sizes : [],
            colors: Array.isArray(data.colors) ? data.colors : [],
          });
        }
      } catch (err) {
        console.error(`[orders] failed to read product ${id}:`, err);
      }
    })
  );
  return map;
}

async function isOrderNumberUnique(db: any, orderNumber: string): Promise<boolean> {
  const snap = await db.collection(ORDERS_COLLECTION).where("orderNumber", "==", orderNumber).limit(1).get();
  return snap.empty;
}

async function generateUniqueOrderNumber(db: any): Promise<string> {
  let attempts = 0;
  while (attempts < 10) {
    const candidate = generateOrderNumber();
    if (await isOrderNumberUnique(db, candidate)) {
      return candidate;
    }
    attempts++;
  }
  throw new Error("Unable to generate a unique order number.");
}

async function sendPrivyrNotification(orderData: Record<string, unknown>): Promise<void> {
  const webhookUrl = process.env.PRIVYR_WEBHOOK_URL;
  if (!webhookUrl) {
    console.error("[orders] PRIVYR_WEBHOOK_URL not configured");
    return;
  }
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });
  } catch (err) {
    console.error("[orders] Privyr notification failed (order still saved):", err);
  }
}

async function initializePaystackTransaction({
  amountKobo,
  reference,
  email,
  orderNumber,
}: {
  amountKobo: number;
  reference: string;
  email: string;
  orderNumber: string;
}): Promise<string | null> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("[orders] PAYSTACK_SECRET_KEY not configured");
    return null;
  }
  try {
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountKobo,
        reference,
        email,
        currency: "NGN",
        metadata: { orderNumber },
      }),
    });
    const data = await res.json();
    return data.data?.access_code ?? null;
  } catch (err) {
    console.error("[orders] Paystack initialization failed:", err);
    return null;
  }
}

export default async function handler(req: any, res: any): Promise<void> {

  if (req.method !== "POST") {
    json(405, { error: "Method not allowed. Use POST." }, res);
    return;
  }

  let body: any;
  try {
    body = typeof req.body === "object" ? req.body : JSON.parse(req.body ?? "{}");
  } catch {
    json(400, { error: "Invalid JSON body." }, res);
    return;
  }

  const requestValidation = validateRequest(body);
  if ("error" in requestValidation) {
    json(400, { error: requestValidation.error }, res);
    return;
  }

  const {
    name,
    phone,
    email,
    address,
    city,
    state,
    region,
    paymentMethod,
    items: rawItems,
  } = requestValidation;

  const itemValidation = validateItems(rawItems);
  if ("error" in itemValidation) {
    json(400, { error: itemValidation.error }, res);
    return;
  }

  const db = await getDb();
  if (!db) {
    json(500, { error: "Database is not configured." }, res);
    return;
  }

  const productIds = [...new Set(itemValidation.items.map((i) => i.productId))];
  const productMap = await readProductPrices(db, productIds);

  const validatedItems: ValidatedItem[] = [];
  let subtotal = 0;

  for (const item of itemValidation.items) {
    const product = productMap.get(item.productId);
    if (!product) {
      json(400, { error: `Product ${item.productId} not found.` }, res);
      return;
    }
    if (product.sizes.length > 0 && !product.sizes.includes(item.size)) {
      json(400, { error: `Invalid size "${item.size}" for product ${item.productId}.` }, res);
      return;
    }
    if (product.colors.length > 0 && !product.colors.includes(item.color)) {
      json(400, { error: `Invalid color "${item.color}" for product ${item.productId}.` }, res);
      return;
    }

    const subtotalItem = product.price * item.quantity;
    validatedItems.push({
      ...item,
      productName: product.name,
      price: product.price,
      subtotal: subtotalItem,
    });
    subtotal += subtotalItem;
  }

  const shipping = getShippingRegion(region);
  if (!shipping) {
    json(400, { error: "Invalid delivery region." }, res);
    return;
  }
  const shippingFee = shipping.fee;
  const total = subtotal + shippingFee;

  let orderNumber: string;
  try {
    orderNumber = await generateUniqueOrderNumber(db);
  } catch (err) {
    console.error("[orders] order number generation failed:", err);
    json(500, { error: "Could not create order number." }, res);
    return;
  }

  const normalizedPhone = normalizePhone(phone);
  const now = new Date().toISOString();
  const customerEmail = email || `${normalizedPhone}@order.chixatslimfit.com`;

  const orderDoc = {
    orderNumber,
    customer: {
      name,
      phone: normalizedPhone,
      email: customerEmail,
      address,
      city,
      state,
      region: shipping.label,
    },
    items: validatedItems.map((i) => ({
      productId: i.productId,
      productName: i.productName,
      price: i.price,
      size: i.size,
      color: i.color,
      quantity: i.quantity,
      subtotal: i.subtotal,
    })),
    paymentMethod,
    paymentStatus: "pending",
    orderStatus: "pending",
    statusHistory: [
      {
        status: "pending",
        timestamp: now,
        note: paymentMethod === "delivery" ? "Order placed (pay on delivery)" : "Order placed (awaiting payment)",
      },
    ],
    totals: {
      subtotal,
      shippingFee,
      total,
    },
    shipping: {
      region: shipping.label,
      fee: shippingFee,
    },
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.collection(ORDERS_COLLECTION).doc(orderNumber).set(orderDoc);
  } catch (err) {
    console.error("[orders] failed to save order:", err);
    json(500, { error: "Failed to save order." }, res);
    return;
  }

  await sendPrivyrNotification({
    type: "new_order",
    store: "CHIXAT SLIM FIT",
    orderNumber,
    payment: {
      method: paymentMethod === "delivery" ? "Pay on Delivery" : "Paystack",
      reference: orderNumber,
      amount: total,
      status: "pending",
    },
    customer: orderDoc.customer,
    items: orderDoc.items,
    subtotal,
    shipping: orderDoc.shipping,
    total,
    timestamp: now,
  });

  let accessCode: string | null = null;
  let paystackError: string | null = null;

  if (paymentMethod === "paystack") {
    accessCode = await initializePaystackTransaction({
      amountKobo: Math.round(total * 100),
      reference: orderNumber,
      email: customerEmail,
      orderNumber,
    });
    if (!accessCode) {
      paystackError = "Payment initialization failed. Order is saved; contact support.";
    }
  }

  json(200, {
    success: true,
    orderNumber,
    paymentMethod,
    paymentStatus: "pending",
    orderStatus: "pending",
    total,
    shippingFee,
    subtotal,
    accessCode,
    error: paystackError,
  }, res);
}
