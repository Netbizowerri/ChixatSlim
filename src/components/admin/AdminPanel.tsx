import { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../../lib/firebase";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";

const ADMIN_UID = "urwervtsz2d7wioD792Bsxlaf3l1";

export default function AdminPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthorized(u?.uid === ADMIN_UID);
      setChecking(false);
    });
    return unsub;
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="bg-gray-900 rounded-2xl max-w-md w-full p-8 border border-gray-800 text-center">
          <h2 className="text-white text-xl font-bold mb-2">Admin Not Configured</h2>
          <p className="text-gray-400 text-sm">
            Add VITE_FIREBASE_* values to `.env` and restart the dev server.
          </p>
        </div>
      </div>
    );
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSuccess={() => {}} />;
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="bg-gray-900 rounded-2xl max-w-md w-full p-8 border border-gray-800 text-center">
          <h2 className="text-white text-xl font-bold mb-2">Access Denied</h2>
          <p className="text-gray-400 text-sm">
            Your account does not have admin permissions.
          </p>
        </div>
      </div>
    );
  }

  return <AdminDashboard />;
}
