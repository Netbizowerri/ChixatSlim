let db: any = null;
let initPromise: Promise<void> | null = null;

export async function getDb(): Promise<any> {
  if (db) return db;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const adminModule = await import("firebase-admin");
        const admin = ((adminModule as { default?: unknown }).default ?? adminModule) as any;
        const raw = process.env.FIREBASE_SERVICE_ACCOUNT || "{}";
        const serviceAccount = JSON.parse(raw);
        if (!admin.apps.length) {
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
          });
        }
        db = admin.firestore();
      } catch (err) {
        console.error("[firebaseAdmin] init failed:", err);
      }
    })();
  }
  await initPromise;
  return db;
}
