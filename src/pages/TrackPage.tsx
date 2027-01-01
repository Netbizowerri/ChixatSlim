import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Phone, Package, Truck, CheckCircle2, Clock, XCircle } from "lucide-react";

const STATUS_ORDER: string[] = ["pending", "processing", "shipped", "delivered", "cancelled"];

const STATUS_LABEL: Record<string, string> = {
  pending: "Order Placed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_ICON: Record<string, any> = {
  pending: Package,
  processing: Clock,
  shipped: Truck,
  delivered: CheckCircle2,
  cancelled: XCircle,
};

export default function TrackPage() {
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setSubmitted(false);

    if (!orderNumber.trim() || !phone.trim()) {
      setError("Please enter both your order number and phone number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found. Please check your order number and phone.");
        setLoading(false);
        return;
      }
      setOrder(data);
      setSubmitted(true);
    } catch {
      setError("Unable to reach the server. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const statusIndex = order?.orderStatus
    ? STATUS_ORDER.indexOf(order.orderStatus)
    : -1;

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-xl mx-auto px-4">
        <nav className="mb-6">
          <button
            onClick={() => navigate("/")}
            className="text-orange-600 hover:text-orange-500 text-sm font-medium flex items-center gap-1"
          >
            ← Back to Shop
          </button>
        </nav>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Track Order</h1>
            <p className="text-gray-500 text-sm">
              Enter your order number and phone number to check your order status.
            </p>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. CHX-AB12CD34"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white font-bold py-3.5 rounded-lg transition disabled:opacity-60"
              >
                {loading ? "Checking…" : "Check Order Status"}
              </button>
            </form>
          ) : null}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              <XCircle size={16} className="flex-shrink-0 mr-2" />
              {error}
            </div>
          )}

          {order && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800">
                  Order #{order.orderNumber}
                </h2>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    order.orderStatus === "delivered"
                      ? "bg-green-100 text-green-700"
                      : order.orderStatus === "shipped"
                        ? "bg-blue-100 text-blue-700"
                        : order.orderStatus === "processing"
                          ? "bg-orange-100 text-orange-700"
                          : order.orderStatus === "cancelled"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {STATUS_LABEL[order.orderStatus] || order.orderStatus}
                </span>
              </div>

              <div className="space-y-4">
                {STATUS_ORDER.map((status, i) => {
                  const Icon = STATUS_ICON[status];
                  const isActive = statusIndex >= i;
                  const isCurrent = statusIndex === i;
                  return (
                    <div key={status} className="flex items-center gap-3">
                      <div className="relative flex-shrink-0 w-8 h-8">
                        {isCurrent ? (
                          <div className="w-8 h-8 rounded-full border-2 border-orange-500 flex items-center justify-center">
                            <Icon size={14} className="text-orange-600" />
                          </div>
                        ) : isActive ? (
                          <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                            <CheckCircle2 size={10} className="text-white" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center">
                            <Icon size={12} className="text-gray-400" />
                          </div>
                        )}
                        {i < STATUS_ORDER.length - 1 && (
                          <div className="absolute -top-3 -bottom-3 left-3 w-0.5">
                            <div
                              className={`h-full ${
                                isActive ? "bg-orange-500" : "bg-gray-200"
                              }`}
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-semibold ${
                          isCurrent ? "text-orange-600" : "text-gray-700"
                        }`}>
                          {STATUS_LABEL[status]}
                        </p>
                        <p className="text-xs text-gray-500">
                          {isCurrent
                            ? "Current status"
                            : isActive
                              ? "Completed"
                              : "Upcoming"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {order.paymentStatus && order.paymentStatus !== order.orderStatus && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-sm text-blue-800">
                    <Phone size={14} className="flex-shrink-0 mr-2" />
                    Payment status:{" "}
                    <span className="font-semibold">{order.paymentStatus}</span>
                  </p>
                </div>
              )}

              {order.total != null && (
                <div className="mt-4 flex justify-between pt-3 border-t border-gray-100 text-sm">
                  <span className="text-gray-600">Order total</span>
                  <span className="font-bold text-gray-800">
                    ₦{order.total.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-gray-500 text-xs mt-6">
          CHIXAT SLIM FIT — {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
