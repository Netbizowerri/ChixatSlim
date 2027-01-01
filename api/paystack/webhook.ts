import crypto from "crypto";
import { getDb } from "../_lib/firebaseAdmin.js";

const ORDERS_COLLECTION = "slimfit_orders";

const PRIVYR_WEBHOOK_URL = process.env.PRIVYR_WEBHOOK_URL;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function sendPaymentConfirmedNotification(orderData: Record<string, unknown>): Promise<void> {
  if (!PRIVYR_WEBHOOK_URL) return;
  try {
    await fetch(PRIVYR_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });
  } catch (err) {
    console.error("[webhook] Privyr payment-confirmed notification failed:", err);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return json(405, { error: "Method not allowed. Use POST." });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("[webhook] PAYSTACK_SECRET_KEY not configured");
    return json(500, { error: "Webhook not configured." });
  }

  const signature = request.headers.get("x-paystack-signature");
  if (!signature) {
    return json(401, { error: "Missing x-paystack-signature header." });
  }

  const bodyText = await request.text();

  const hash = crypto
    .createHmac("sha512", secretKey)
    .update(bodyText)
    .digest("hex");

  if (hash !== signature) {
    console.error("[webhook] signature mismatch");
    return json(401, { error: "Invalid signature." });
  }

  let event: any;
  try {
    event = JSON.parse(bodyText);
  } catch {
    return json(400, { error: "Invalid JSON body." });
  }

  const { event: eventType, data } = event;
  const reference = data?.reference;
  const status = data?.status;
  const currency = data?.currency;
  const amount = data?.amount;

  if (!reference || typeof reference !== "string") {
    return json(200, { received: true, skipped: "no reference" });
  }

  const db = await getDb();
  if (!db) {
    return json(500, { error: "Database is not configured." });
  }

  const orderRef = db.collection(ORDERS_COLLECTION).doc(reference);
  const orderSnap = await orderRef.get();

  if (!orderSnap.exists) {
    return json(200, { received: true, skipped: "order not found" });
  }

  const now = new Date().toISOString();
  const current = orderSnap.data() || {};
  const updates: any = { updatedAt: now };
  let orderBecamePaid = false;

  if (
    eventType === "charge.success" &&
    status === "success" &&
    currency === "NGN" &&
    typeof amount === "number" &&
    amount === Math.round((current.totals?.total || 0) * 100)
  ) {
    // Never change an order already marked paid.
    if (current.paymentStatus !== "paid") {
      updates.paymentStatus = "paid";
      updates.orderStatus = "processing";
      updates.statusHistory = [
        ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
        { status: "paid", timestamp: now, note: "Paystack payment verified via webhook" },
      ];
      orderBecamePaid = true;
    }
  } else if (eventType === "charge.failed") {
    // Never change an order already marked paid.
    if (current.paymentStatus !== "paid") {
      updates.paymentStatus = "failed";
      // Leave orderStatus "pending" — do not overwrite a paid order.
      updates.statusHistory = [
        ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
        { status: "failed", timestamp: now, note: "Paystack payment failed" },
      ];
    }
  }

  try {
    await orderRef.set(updates, { merge: true });
  } catch (err) {
    console.error("[webhook] failed to update order:", err);
    return json(500, { error: "Failed to update order." });
  }

  // Notify Privyr when an order first becomes paid. A failure must not undo
  // the payment update already written to the database.
  if (orderBecamePaid) {
    await sendPaymentConfirmedNotification({
      type: "payment_confirmed",
      store: "CHIXAT SLIM FIT",
      orderNumber: reference,
      payment: {
        method: "Paystack",
        reference,
        amount: typeof amount === "number" ? amount / 100 : current.totals?.total,
        status: "paid",
      },
      customer: current.customer,
      items: current.items,
      totals: current.totals,
      timestamp: now,
    });
  }

  return json(200, { received: true, event: eventType, reference, status });
}
