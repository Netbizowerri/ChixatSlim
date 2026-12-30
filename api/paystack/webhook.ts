import crypto from "crypto";
import { getDb } from "../_lib/firebaseAdmin.js";

const ORDERS_COLLECTION = "slimfit_orders";

function setCors(res: any): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-paystack-signature");
}

function json(res: any, status: number, body: unknown): void {
  setCors(res);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function rawBody(req: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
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

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("[webhook] PAYSTACK_SECRET_KEY not configured");
    json(res, 500, { error: "Webhook not configured." });
    return;
  }

  const signature = req.headers["x-paystack-signature"];
  if (!signature) {
    json(res, 401, { error: "Missing x-paystack-signature header." });
    return;
  }

  let bodyBuffer: Buffer;
  try {
    bodyBuffer = await rawBody(req);
  } catch (err) {
    console.error("[webhook] failed to read raw body:", err);
    json(res, 400, { error: "Unable to read request body." });
    return;
  }

  // Verify Paystack signature against the RAW request body text.
  const hash = crypto
    .createHmac("sha512", secretKey)
    .update(bodyBuffer)
    .digest("hex");

  if (hash !== signature) {
    console.error("[webhook] signature mismatch");
    json(res, 401, { error: "Invalid signature." });
    return;
  }

  let event: any;
  try {
    event = JSON.parse(bodyBuffer.toString("utf8"));
  } catch {
    json(res, 400, { error: "Invalid JSON body." });
    return;
  }

  const { event: eventType, data } = event;
  const reference = data?.reference;
  const status = data?.status;

  if (!reference || typeof reference !== "string") {
    json(res, 200, { received: true, skipped: "no reference" });
    return;
  }

  const db = await getDb();
  if (!db) {
    json(res, 500, { error: "Database is not configured." });
    return;
  }

  // Idempotent update: only transition terminal payment states forward.
  const orderRef = db.collection(ORDERS_COLLECTION).doc(reference);
  const orderSnap = await orderRef.get();

  if (!orderSnap.exists) {
    json(res, 200, { received: true, skipped: "order not found" });
    return;
  }

  const now = new Date().toISOString();
  const updates: any = { updatedAt: now };

  if (eventType === "charge.success" && status === "success") {
    const current = orderSnap.data() || {};
    if (current.paymentStatus !== "paid") {
      updates.paymentStatus = "paid";
      updates.orderStatus = "processing";
      updates.statusHistory = [
        ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
        { status: "paid", timestamp: now, note: "Paystack payment verified via webhook" },
      ];
    }
  } else if (eventType === "charge.failed") {
    updates.paymentStatus = "failed";
    updates.orderStatus = "failed";
    updates.statusHistory = [
      ...(Array.isArray((orderSnap.data() || {}).statusHistory)
        ? (orderSnap.data() as any).statusHistory
        : []),
      { status: "failed", timestamp: now, note: "Paystack payment failed" },
    ];
  }

  try {
    await orderRef.set(updates, { merge: true });
  } catch (err) {
    console.error("[webhook] failed to update order:", err);
    json(res, 500, { error: "Failed to update order." });
    return;
  }

  json(res, 200, { received: true, event: eventType, reference, status });
}
