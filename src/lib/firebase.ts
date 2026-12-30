import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Firebase is optional at runtime: the storefront renders fine without it, but
// initializing with an undefined API key throws and blanks the whole app.
const isConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

if (!isConfigured) {
  console.warn(
    "[firebase] Missing VITE_FIREBASE_* env vars — admin dashboard disabled."
  );
}

export const isFirebaseConfigured = isConfigured;

const app = isConfigured ? initializeApp(firebaseConfig) : null;

// Types stay non-nullable so existing call sites compile unchanged; callers must
// check `isFirebaseConfigured` before touching them.
export const auth = (app ? getAuth(app) : null) as NonNullable<
  ReturnType<typeof getAuth>
>;
export const db = (app ? getFirestore(app) : null) as NonNullable<
  ReturnType<typeof getFirestore>
>;
export default app;
