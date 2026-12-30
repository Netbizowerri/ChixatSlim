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

  const orderNumber =
    body?.orderNumber || body?.reference || body?.order_number;
  if (!orderNumber || typeof orderNumber !== "string") {
    json(res, 400, { error: "orderNumber is required." });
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
  json(res, 200, {
    orderNumber: data?.orderNumber,
    orderStatus: data?.orderStatus,
    paymentStatus: data?.paymentStatus,
    paymentMethod: data?.paymentMethod,
    total: data?.totals?.total,
    subtotal: data?.totals?.subtotal,
    shippingFee: data?.totals?.shippingFee,
    customer: data?.customer,
    items: data?.items,
    shipping: data?.shipping,
    createdAt: data?.createdAt,
    updatedAt: data?.updatedAt,
    statusHistory: data?.statusHistory,
  });
}
