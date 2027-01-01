import { getDb } from "../_lib/firebaseAdmin.js";
import { getAuth } from "firebase-admin/auth";

const ORDERS_COLLECTION = "slimfit_orders";
const ADMIN_UID = "urwervtsz2d7wioD792Bsxlaf3l1";

const ALLOWED_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

function json(status: number, body: unknown, res: any): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export default async function handler(req: any, res: any): Promise<void> {
  if (req.method !== "POST") {
    json(405, { error: "Method not allowed. Use POST." }, res);
    return;
  }

  // Verify Firebase ID token
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    json(401, { error: "Missing or invalid Authorization header." }, res);
    return;
  }
  const idToken = authHeader.slice(7);

  // Ensure the admin app is initialized before verifying the token.
  const db = await getDb();
  if (!db) {
    json(500, { error: "Database is not configured." }, res);
    return;
  }

  let decodedToken: any;
  try {
    decodedToken = await getAuth().verifyIdToken(idToken);
  } catch (err) {
    json(401, { error: "Invalid or expired ID token." }, res);
    return;
  }

  if (decodedToken.uid !== ADMIN_UID) {
    json(403, { error: "Admin access required." }, res);
    return;
  }

  const { orderNumber, status } = req.body;
  if (!orderNumber || typeof orderNumber !== "string") {
    json(400, { error: "orderNumber is required." }, res);
    return;
  }
  if (!status || !ALLOWED_STATUSES.includes(status)) {
    json(400, { error: `status must be one of: ${ALLOWED_STATUSES.join(", ")}.` }, res);
    return;
  }

  const orderRef = db.collection(ORDERS_COLLECTION).doc(orderNumber);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    json(404, { error: "Order not found." }, res);
    return;
  }

  const now = new Date().toISOString();
  const current = orderSnap.data() || {};
  const statusHistory = Array.isArray(current.statusHistory) ? current.statusHistory : [];

  await orderRef.set(
    {
      orderStatus: status,
      updatedAt: now,
      statusHistory: [
        ...statusHistory,
        { status, timestamp: now, note: `Order status updated to ${status} by admin` },
      ],
    },
    { merge: true }
  );

  json(200, { success: true, orderNumber, status }, res);
}
