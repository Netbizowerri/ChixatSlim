import { getDb } from "../_lib/firebaseAdmin.js";

const ORDERS_COLLECTION = "slimfit_orders";

function setCors(res: any): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function json(res: any, status: number, body: unknown): void {
  setCors(res);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);
  return digits;
}

export default async function handler(req: any, res: any): Promise<void> {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== "POST") {
    json(res, 405, { error: "Method not allowed. Use POST." });
    return;
  }

  let body: any;
  try {
    body =
      typeof req.body === "object" ? req.body : JSON.parse(req.body ?? "{}");
  } catch {
    json(res, 400, { error: "Invalid JSON body." });
    return;
  }

  const orderNumber = body?.orderNumber;
  const phone = body?.phone;

  if (!orderNumber || typeof orderNumber !== "string") {
    json(res, 400, { error: "orderNumber is required." });
    return;
  }
  if (!phone || typeof phone !== "string") {
    json(res, 400, { error: "phone is required." });
    return;
  }

  const db = await getDb();
  if (!db) {
    json(res, 500, { error: "Database is not configured." });
    return;
  }

  const snap = await db.collection(ORDERS_COLLECTION).doc(orderNumber).get();
  if (!snap.exists) {
    json(res, 404, { error: "Order not found." });
    return;
  }

  const data = snap.data();
  const normalizedInput = normalizePhone(phone);
  const storedPhone = data?.customer?.phone;

  if (storedPhone !== normalizedInput) {
    json(res, 404, { error: "Order not found." });
    return;
  }

  json(res, 200, {
    orderNumber: data?.orderNumber,
    orderStatus: data?.orderStatus,
    paymentStatus: data?.paymentStatus,
    total: data?.totals?.total,
    items: data?.items,
    statusHistory: data?.statusHistory,
  });
}
