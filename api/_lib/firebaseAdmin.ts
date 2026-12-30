import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

let db: any = null;
let initPromise: Promise<void> | null = null;

export async function getDb(): Promise<any> {
  if (db) return db;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const raw = process.env.FIREBASE_SERVICE_ACCOUNT || "{}";
        const serviceAccount = JSON.parse(raw);
        if (!getApps().length) {
          initializeApp({
            credential: cert(serviceAccount),
          });
        }
        db = getFirestore();
      } catch (err) {
        console.error("[firebaseAdmin] init failed:", err);
      }
    })();
  }
  await initPromise;
  return db;
}
