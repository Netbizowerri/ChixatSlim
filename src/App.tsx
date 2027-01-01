import { useState, useEffect, useRef, useCallback, Suspense, lazy } from "react";
import { Routes, Route, Link, Navigate, useLocation, useNavigate, matchPath } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, Search, Menu, X, Phone, Star } from "lucide-react";
import PaystackPop from "@paystack/inline-js";
import HomePage from "./components/HomePage";
import StickyFooter from "./components/StickyFooter";
import ChatWidget from "./components/ChatWidget";
import TrackPage from "./pages/TrackPage";

const AdminPanel = lazy(() => import("./components/admin/AdminPanel"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
import { loadProducts } from "./lib/productService";
import { CATEGORY_GROUPS, categoryPath, getCategoryGroupId, getCategoryGroup, resolveCategoryParam } from "./lib/categories";
import { productPath } from "./lib/slug";
import { SHIPPING_REGIONS, SHIPPING_GROUPS, getShippingRegion } from "./lib/shipping";
import type { Product, CartItem, ToastMessage } from "./lib/types";

const CATEGORIES = [
  { id: "all", name: "All Products", icon: "🛍️", tagline: "Everything", subcategories: [] as string[] },
  ...CATEGORY_GROUPS.map((g) => ({
    id: g.id as string,
    name: g.name,
    icon: g.emoji,
    tagline: g.tagline,
    subcategories: g.subcategories,
  })),
];

const BANNERS = [
  {
    bg: "linear-gradient(135deg, #14532d 0%, #3f6212 50%, #a16207 100%)",
    title: "Slimming Tea Season 🍵",
    subtitle: "Detox, burn fat & glow — up to 20% OFF our signature tea combos",
    cta: "Shop Teas",
    target: "tea",
  },
  {
    bg: "linear-gradient(135deg, #FF6B35 0%, #F7931E 50%, #FFB347 100%)",
    title: "Just Got Paid Deals!",
    subtitle: "Up to 20% OFF on all Colombian Fajas",
    cta: "Shop Shapewear",
    target: "shapewear",
  },
  {
    bg: "linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #ec4899 100%)",
    title: "New: Nightwear Collection 🌙",
    subtitle: "Flattering sleepwear & loungewear — comfort meets confidence",
    cta: "Shop Nightwear",
    target: "nightwear",
  },
];

const GROUP_STYLES: Record<string, { gradient: string; ring: string; chip: string }> = {
  all: { gradient: "linear-gradient(135deg,#f97316,#fbbf24)", ring: "ring-orange-300", chip: "bg-orange-500" },
  tea: { gradient: "linear-gradient(135deg,#16a34a,#84cc16)", ring: "ring-lime-300", chip: "bg-green-600" },
  shapewear: { gradient: "linear-gradient(135deg,#f97316,#fb923c)", ring: "ring-orange-300", chip: "bg-orange-500" },
  nightwear: { gradient: "linear-gradient(135deg,#7c3aed,#ec4899)", ring: "ring-purple-300", chip: "bg-purple-600" },
};

// ─── Utility Functions ────────────────────────────────────────────
function formatPrice(price: number): string {
  return `₦${price.toLocaleString()}`;
}

// ─── Main App ─────────────────────────────────────────────────────
export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const shopMatch = matchPath("/shop/:category", location.pathname);
  const category = resolveCategoryParam(shopMatch?.params.category);
  const isShop = location.pathname === "/shop" || location.pathname.startsWith("/shop/");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [bannerIndex, setBannerIndex] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderForm, setOrderForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    region: "",
  });
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{ orderNumber: string; paymentMethod: "paystack" | "delivery"; paymentStatus: string } | null>(null);
  const [retryAccessCode, setRetryAccessCode] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "delivery">("paystack");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const toastIdRef = useRef(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
const bannerTimerRef = useRef<any>(undefined);

  // Load products from Firestore
  useEffect(() => {
    loadProducts().then((list) => {
      if (list.length > 0) {
        setProducts(list);
      }
      setProductsLoading(false);
    });
  }, []);

  // Banner auto-rotation
  useEffect(() => {
    bannerTimerRef.current = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % BANNERS.length);
    }, 4000);
    return () => clearInterval(bannerTimerRef.current);
  }, []);

  // Toast auto-dismiss
  useEffect(() => {
    if (toasts.length > 0) {
      const timer = setTimeout(() => {
        setToasts((prev) => prev.slice(1));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toasts]);

  // Body scroll lock
  useEffect(() => {
    if (cartOpen || checkoutOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [cartOpen, checkoutOpen]);

  // Scroll to top (when there is no hash target) + restore default SEO tags on non-product routes
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (!location.pathname.startsWith("/products/")) {
      const baseTitle =
        "CHIXAT SLIM FIT — Slimming Teas, Shapewear & Nightwear | Nigeria";
      const baseDescription =
        "Shop CHIXAT SLIM FIT slimming teas, Colombian shapewear, waist trainers and nightwear. Fast nationwide & international delivery. Pay online or on delivery.";
      document.title = baseTitle;
      document.getElementById("product-json-ld")?.remove();
      const setAttr = (sel: string, attr: string, val: string) => {
        let el = document.head.querySelector(sel);
        if (!el) {
          el = document.createElement("meta");
          document.head.appendChild(el);
        }
        el.setAttribute(attr, val);
      };
      setAttr('meta[name="description"]', "content", baseDescription);
      setAttr('meta[property="og:title"]', "content", baseTitle);
      setAttr('meta[property="og:description"]', "content", baseDescription);
      setAttr('meta[property="og:type"]', "content", "website");
      setAttr('meta[property="og:url"]', "content", "https://www.chixatslimfit.com/");
      setAttr('meta[name="twitter:title"]', "content", baseTitle);
      setAttr('meta[name="twitter:description"]', "content", baseDescription);
      const canonical = document.head.querySelector('link[rel="canonical"]');
      if (canonical) canonical.setAttribute("href", "https://www.chixatslimfit.com/");
    }
  }, [location.pathname, location.hash]);

  // Scroll to in-page sections (e.g. /#categories) once the page has mounted
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        window.clearInterval(timer);
      } else if (++tries >= 20) {
        window.clearInterval(timer);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [location.hash, location.pathname, location.key]);

  // Close the assistant whenever the page changes; also keep it off admin pages
  const isAdminRoute = location.pathname.startsWith("/admin");
  useEffect(() => {
    setChatOpen(false);
  }, [location.pathname, location.hash]);

  const toggleChat = useCallback(() => setChatOpen((v) => !v), []);
  const closeChat = useCallback(() => setChatOpen(false), []);

  // Admin login via legacy URL hash (#/adminlogin -> /adminlogin)
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === "#/adminlogin" || hash === "#adminlogin") {
        navigate("/adminlogin", { replace: true });
        window.history.replaceState(null, "", "/adminlogin");
      }
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, [navigate]);

  const addToast = useCallback((message: string, type: ToastMessage["type"] = "success") => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const addProductToCart = useCallback(
    (product: Product, selectedSize: string, selectedColor: string) => {
      const finalSize = product.sizes.length > 0 ? selectedSize : "Standard";
      const finalColor = product.colors.length > 0 ? selectedColor : "Standard";

      if (product.sizes.length > 0 && !selectedSize) {
        addToast("Please select a size", "error");
        return;
      }
      if (product.colors.length > 0 && !selectedColor) {
        addToast("Please select a color", "error");
        return;
      }

      setCart((prev) => {
        const existing = prev.find(
          (item) =>
            item.productId === product.id &&
            item.size === finalSize &&
            item.color === finalColor
        );
        if (existing) {
          return prev.map((item) =>
            item === existing
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            size: finalSize,
            color: finalColor,
            quantity: 1,
          },
        ];
      });

      addToast(`${product.name} added to cart!`, "success");
      setCartOpen(true);
    },
    [addToast]
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateQuantity = useCallback(
    (index: number, delta: number) => {
      setCart((prev) =>
        prev.map((item, i) => {
          if (i !== index) return item;
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        })
      );
    },
    []
  );

  const cartTotal = cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return sum + (product?.price || 0) * item.quantity;
  }, 0);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const selectedShipping = getShippingRegion(orderForm.region);
  const shippingFee = selectedShipping?.fee ?? 0;
  const orderTotal = cartTotal + shippingFee;

  const filteredProducts = products
    .filter((p) => {
      const matchesCategory =
        category === "all" ||
        p.category === category ||
        getCategoryGroupId(p.category) === category;
      const matchesSearch =
        searchQuery === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      // Teas are our hero category — always surface them first in "All Products".
      if (category === "all") {
        const rank = (c: string) => (getCategoryGroupId(c) === "tea" ? 0 : 1);
        return rank(a.category) - rank(b.category);
      }
      return 0;
    });

  const activeGroupMeta = (() => {
    if (category === "all") {
      return { id: "all", name: "All Products", tagline: "Our full collection", icon: "🛍️" };
    }
    const g = CATEGORY_GROUPS.find((x) => x.id === category);
    if (g) return { id: g.id, name: g.name, tagline: g.tagline, icon: g.emoji };
    return { id: "sub", name: category, tagline: getCategoryGroup(category).name, icon: "✨" };
  })();

  const countForGroup = (groupId: string) => {
    if (groupId === "all") return products.length;
    return products.filter((p) => getCategoryGroupId(p.category) === groupId).length;
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    const shipping = getShippingRegion(orderForm.region);
    if (!shipping) {
      addToast("Please select your delivery region to calculate shipping.", "error");
      return;
    }
    setIsSubmitting(true);

    const orderItems = cart.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return {
        productId: product?.id,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
      };
    });

    const payload = {
      name: orderForm.name,
      phone: orderForm.phone,
      email: orderForm.email || undefined,
      address: orderForm.address,
      city: orderForm.city,
      state: orderForm.state,
      region: orderForm.region,
      paymentMethod,
      items: orderItems,
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to place order.", "error");
        setIsSubmitting(false);
        return;
      }

      // Order saved on the server.
      const { orderNumber, accessCode, paymentStatus } = data;
      setPlacedOrder({ orderNumber, paymentMethod, paymentStatus: paymentStatus || "pending" });

      if (paymentMethod === "delivery") {
        setCart([]);
        setOrderPlaced(true);
        addToast(`Order placed! Pay on delivery. Order #${orderNumber}`, "success");
        setIsSubmitting(false);
        return;
      }

      // ─── Paystack: resume the transaction the server initialized ───
      if (!accessCode) {
        setOrderPlaced(true);
        addToast("Payment did not start. Your order is saved (Order #" + orderNumber + ").", "error");
        setIsSubmitting(false);
        return;
      }

      // Keep the cart until payment succeeds; store the access code so the
      // customer can retry the same order instead of creating a new one.
      setRetryAccessCode(accessCode);
      setIsSubmitting(false);
    } catch (err) {
      addToast("Failed to place order. Please try again.", "error");
      setIsSubmitting(false);
    }
  };

  const retryPayment = () => {
    if (!retryAccessCode) return;
    setIsSubmitting(true);
    const paystackInstance = new PaystackPop();
    paystackInstance.resumeTransaction(retryAccessCode, {
      onLoad: () => {},
      onSuccess: () => {
        setCart([]);
        setRetryAccessCode(null);
        setOrderPlaced(true);
        addToast("Payment completed — we're confirming your order. Order #" + placedOrder?.orderNumber, "info");
        setIsSubmitting(false);
      },
      onCancel: () => {
        addToast("Payment cancelled. You can retry again.", "info");
        setIsSubmitting(false);
      },
      onError: (error: { message: string }) => {
        addToast(`Payment error: ${error.message}`, "error");
        setIsSubmitting(false);
      },
    });
  };

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-100 font-sans overflow-x-hidden">
      {/* ─── Toast Notifications ─── */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-lg px-4 py-3 shadow-lg text-white text-sm font-medium animate-slide-in ${
              toast.type === "success"
                ? "bg-green-500"
                : toast.type === "error"
                  ? "bg-red-500"
                  : "bg-blue-500"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>

      {/* ─── Top Call-to-Order Bar ─── */}
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-r from-orange-500 to-amber-500 text-white text-center py-2 text-sm font-semibold flex items-center justify-center gap-2"
      >
        <Phone size={13} /> CALL TO ORDER: +234 911 454 6210
      </motion.div>

      {/* ─── Header ─── */}
      <header className="bg-white shadow-md sticky top-0 z-50" style={{ backdropFilter: "blur(16px)" }}>
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            {/* Mobile menu toggle */}
            <button
              className="lg:hidden p-1 text-gray-700 hover:text-orange-500 transition"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Logo */}
            <div className="flex-shrink-0">
              <Link to="/" aria-label="Chixat Slim Fit — Home" className="block text-left">
                <span className="text-xl md:text-2xl font-extrabold tracking-tight">
                  <span className="text-orange-500">CHIXAT</span>
                  <span className="text-gray-800"> SLIM FIT</span>
                  <Star size={14} className="inline text-orange-400 ml-1 fill-orange-400" />
                </span>
              </Link>
            </div>

            {/* Search Bar */}
            <div className="flex-1 hidden md:flex max-w-2xl">
              <div className="flex w-full">
                <input
                  type="text"
                  placeholder="Search products, brands and categories"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") navigate("/shop");
                  }}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-l-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                />
                <button
                  onClick={() => navigate("/shop")}
                  className="bg-orange-500 text-white px-6 py-2.5 rounded-r-lg hover:bg-orange-600 transition font-semibold text-sm"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Mobile search icon */}
            <button className="md:hidden ml-auto mr-2">
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Category nav links — clear top-level categories */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
              {CATEGORY_GROUPS.map((g) => (
                <Link
                  key={g.id}
                  to={categoryPath(g.id)}
                  className={`px-3 py-2 rounded-full text-sm font-bold transition whitespace-nowrap ${
                    isShop && category === g.id
                      ? g.id === "tea"
                        ? "bg-green-600 text-white"
                        : g.id === "nightwear"
                          ? "bg-purple-600 text-white"
                          : "bg-orange-500 text-white"
                      : g.id === "tea"
                        ? "text-green-700 hover:bg-green-50"
                        : g.id === "nightwear"
                          ? "text-purple-700 hover:bg-purple-50"
                          : "text-orange-600 hover:bg-orange-50"
                  }`}
                >
                  <span className="mr-1">{g.emoji}</span>
                  {g.shortName}
                </Link>
              ))}
            </nav>

            {/* Shop All link */}
            <Link
              to="/shop"
              onClick={() => setSearchQuery("")}
              className="hidden md:flex items-center gap-1.5 text-gray-700 hover:text-orange-500 transition text-sm font-semibold whitespace-nowrap"
            >
              <Search size={16} /> Shop All
            </Link>

            {/* Cart */}
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              className="relative flex items-center gap-2 text-gray-700 hover:text-orange-500 transition text-sm font-medium"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart size={20} />
              <span className="hidden md:inline font-semibold">Cart</span>
              {cartCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="absolute -top-2 -right-1 md:-right-2 bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold"
                >
                  {cartCount}
                </motion.span>
              )}
            </motion.button>
            <Link
              to="/track"
              className="hidden md:inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-orange-500 transition whitespace-nowrap"
            >
              <Phone size={16} /> Track Order
            </Link>
          </div>

          {/* Mobile search */}
          <div className="md:hidden mt-2">
            <div className="flex">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") navigate("/shop");
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:border-orange-400 text-sm"
              />
              <button
                onClick={() => navigate("/shop")}
                className="bg-orange-500 text-white px-4 py-2 rounded-r-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-gray-200 max-h-[70vh] overflow-y-auto">
            <p className="px-6 pt-3 pb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Shop by Category
            </p>
            <Link
              to="/shop"
              onClick={() => { setSearchQuery(""); setMobileMenuOpen(false); }}
              className={`w-full text-left px-6 py-3 text-sm flex items-center gap-3 hover:bg-orange-50 transition ${
                isShop && category === "all" ? "bg-orange-50 text-orange-600 font-semibold" : "text-gray-700"
              }`}
            >
              <span>🛍️</span> All Products
              <span className="ml-auto text-xs text-gray-400">{countForGroup("all")}</span>
            </Link>
            {CATEGORY_GROUPS.map((g) => (
              <div key={g.id} className="border-t border-gray-50">
                <Link
                  to={categoryPath(g.id)}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full text-left px-6 py-3.5 flex items-center gap-3 transition ${
                    isShop && category === g.id
                      ? g.id === "tea"
                        ? "bg-green-50 text-green-700 font-bold"
                        : g.id === "nightwear"
                          ? "bg-purple-50 text-purple-700 font-bold"
                          : "bg-orange-50 text-orange-600 font-bold"
                      : "text-gray-800 font-semibold"
                  }`}
                >
                  <span className="text-lg">{g.emoji}</span>
                  <span className="text-sm">{g.name}</span>
                  <span className="ml-auto text-xs text-gray-400">
                    {countForGroup(g.id)}
                  </span>
                </Link>
                <div className="px-6 pb-2 flex flex-wrap gap-1.5">
                  {g.subcategories.map((sub) => (
                    <Link
                      key={sub}
                      to={categoryPath(sub)}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition ${
                        category === sub
                          ? "bg-gray-900 text-white border-gray-900"
                          : "bg-white text-gray-600 border-gray-200"
                      }`}
                    >
                      {sub}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </header>

      {/* ─── ROUTED PAGES ─── */}
      <AnimatePresence mode="wait">
        <Routes location={location}>
          <Route
            path="/"
            element={
              <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <HomePage products={products} formatPrice={formatPrice} />
              </motion.div>
            }
          />

          <Route
            path="/shop/*"
            element={
              <motion.div key="shop" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="bg-pattern-light">
            {/* ─── SHOP Header ─── */}
            <div className="bg-green-700 py-6 text-white text-center flex flex-col justify-center items-center gap-1">
              <p className="text-lime-200 text-[10px] font-bold uppercase tracking-widest">ChixatSlim Store</p>
              <h2 className="text-lg md:text-2xl font-black font-display leading-tight">
                Slimming Teas, Shapewear & Nightwear
              </h2>
              <p className="text-lime-100 text-xs">Three clear collections — teas are our hero. Pick a category below to begin.</p>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-4">
              <div className="flex gap-4">
          {/* ─── Desktop Sidebar ─── */}
          <aside className="hidden lg:block w-60 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm overflow-hidden sticky top-24">
              <div className="p-4 bg-gray-50 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800 text-sm">
                  Shop by Category
                </h3>
              </div>
              <Link
                to="/shop"
                onClick={() => setSearchQuery("")}
                className={`w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-orange-50 transition border-b border-gray-50 ${
                  category === "all"
                    ? "bg-orange-50 text-orange-600 font-semibold border-l-4 border-l-orange-500"
                    : "text-gray-700"
                }`}
              >
                <span className="text-base">🛍️</span>
                <span className="flex-1">All Products</span>
                <span className="text-[11px] text-gray-400">{countForGroup("all")}</span>
              </Link>
              {CATEGORY_GROUPS.map((g) => {
                const active = category === g.id || g.subcategories.includes(category);
                return (
                  <div key={g.id} className="border-b border-gray-100 last:border-b-0">
                    <Link
                      to={categoryPath(g.id)}
                      className={`w-full text-left px-4 py-3 text-sm flex items-center gap-3 transition ${
                        active ? "font-bold text-gray-900 bg-gray-50" : "text-gray-700 hover:bg-orange-50"
                      }`}
                      style={active ? { borderLeft: `4px solid ${g.id === "tea" ? "#16a34a" : g.id === "nightwear" ? "#7c3aed" : "#f97316"}` } : undefined}
                    >
                      <span className="text-base">{g.emoji}</span>
                      <span className="flex-1">{g.name}</span>
                      <span className="text-[11px] text-gray-400">{countForGroup(g.id)}</span>
                    </Link>
                    {active && g.subcategories.length > 0 && (
                      <div className="bg-gray-50/60 px-4 pb-3 pt-1 flex flex-wrap gap-1.5">
                        {g.subcategories.map((sub) => (
                          <Link
                            key={sub}
                            to={categoryPath(sub)}
                            className={`text-[11px] px-2 py-1 rounded-full border transition ${
                              category === sub
                                ? "bg-gray-900 text-white border-gray-900"
                                : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                            }`}
                          >
                            {sub}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="p-4 bg-orange-50">
                <div className="bg-orange-500 text-white rounded-lg p-3 text-center">
                  <p className="font-bold text-sm">CALL TO ORDER</p>
                  <p className="text-xs mt-1">+234 911 454 6210</p>
                </div>
              </div>
            </div>
          </aside>

          {/* ─── Main Area ─── */}
          <main className="flex-1 min-w-0">
            {/* Big, unmistakable category cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
              <Link
                to="/shop"
                onClick={() => setSearchQuery("")}
                className={`rounded-xl p-3 text-left text-white shadow-md transition-all relative overflow-hidden ${
                  category === "all" ? "ring-4 ring-orange-300 -translate-y-0.5" : "hover:-translate-y-0.5 opacity-95"
                }`}
                style={{ background: GROUP_STYLES.all.gradient }}
              >
                <span className="text-xl">🛍️</span>
                <p className="font-black text-sm md:text-base mt-1">All Products</p>
                <p className="text-xs opacity-90">{countForGroup("all")} items</p>
              </Link>
              {CATEGORY_GROUPS.map((g) => {
                const active = category === g.id;
                const style = GROUP_STYLES[g.id];
                return (
                  <Link
                    key={g.id}
                    to={categoryPath(g.id)}
                    className={`rounded-xl p-3 text-left text-white shadow-md transition-all relative overflow-hidden ${
                      active ? `ring-4 ${style.ring} -translate-y-0.5` : "hover:-translate-y-0.5 opacity-95"
                    }`}
                    style={{ background: style.gradient }}
                  >
                    <span className="text-xl">{g.emoji}</span>
                    <p className="font-black text-sm md:text-base mt-1">{g.name}</p>
                    <p className="text-xs opacity-90">{countForGroup(g.id)} items · {g.tagline}</p>
                  </Link>
                );
              })}
            </div>

            {/* Hero Banner */}
            <div
              className="rounded-lg overflow-hidden mb-3 relative"
              style={{ background: BANNERS[bannerIndex].bg }}
            >
              <div className="p-4 md:p-6 text-white relative z-10">
                <h2 className="text-lg md:text-xl font-extrabold mb-1 leading-tight">
                  {BANNERS[bannerIndex].title}
                </h2>
                <p className="text-sm md:text-base opacity-90 mb-3">
                  {BANNERS[bannerIndex].subtitle}
                </p>
                <Link
                  to={categoryPath(BANNERS[bannerIndex].target)}
                  className="bg-white text-gray-900 px-4 py-2 rounded-full font-bold text-sm hover:bg-gray-100 transition inline-block"
                >
                  {BANNERS[bannerIndex].cta} →
                </Link>
              </div>
              {/* Dots */}
              <div className="absolute bottom-3 right-3 flex gap-2">
                {BANNERS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setBannerIndex(i)}
                    className={`w-2 h-2 rounded-full transition ${
                      i === bannerIndex ? "bg-white" : "bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Category Pills (Mobile) */}
            <div className="flex gap-2 overflow-x-auto pb-3 lg:hidden scrollbar-hide">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  to={cat.id === "all" ? "/shop" : categoryPath(cat.id)}
                  onClick={() => setSearchQuery("")}
                  className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition ${
                    category === cat.id
                      ? cat.id === "tea"
                        ? "bg-green-600 text-white"
                        : cat.id === "nightwear"
                          ? "bg-purple-600 text-white"
                          : "bg-orange-500 text-white"
                      : "bg-white text-gray-700 shadow-sm"
                  }`}
                >
                  {cat.icon} {cat.name}
                </Link>
              ))}
            </div>

            {/* Active subcategory chips for groups */}
            {(() => {
              const g = CATEGORY_GROUPS.find((x) => x.id === category);
              if (!g) return null;
              return (
                <div className="flex flex-wrap gap-2 mb-4">
                  {g.subcategories.map((sub) => (
                    <Link
                      key={sub}
                      to={categoryPath(category === sub ? g.id : sub)}
                      className={`text-xs px-3 py-1.5 rounded-full border font-medium transition ${
                        category === sub
                          ? "bg-gray-900 text-white border-gray-900"
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      {sub}
                    </Link>
                  ))}
                </div>
              );
            })()}

            {/* Products Grid */}
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">
                {activeGroupMeta.name}
                <span className="ml-2 text-xs font-medium text-gray-400">{activeGroupMeta.tagline}</span>
              </h3>
              <span className="text-sm text-gray-500">
                {filteredProducts.length} items
              </span>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center shadow-sm">
                <div className="text-5xl mb-4"></div>
                <p className="text-gray-500 text-lg">No products found</p>
                <Link
                  to="/shop"
                  onClick={() => setSearchQuery("")}
                  className="mt-3 inline-block text-orange-500 font-medium hover:underline text-sm"
                >
                  Clear filters
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
                {filteredProducts.map((product) => (
                  <Link
                    key={product.id}
                    to={productPath(product)}
                    className="block bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer group"
                  >
                    {/* Product Image */}
                    <div className="relative aspect-square bg-gray-50 overflow-hidden">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        loading="lazy"
                        width="400"
                        height="400"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Crect fill='%23f0f0f0' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='14'%3EImage%3C/text%3E%3C/svg%3E";
                        }}
                      />
                      {product.badge && (
                        <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded">
                          {product.badge}
                        </span>
                      )}
                      {(() => {
                        const gid = getCategoryGroupId(product.category);
                        const grp = CATEGORY_GROUPS.find((x) => x.id === gid)!;
                        return (
                          <span className={`absolute bottom-2 left-2 text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${GROUP_STYLES[gid].chip}`}>
                            {grp.emoji} {grp.shortName}
                          </span>
                        );
                      })()}
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-end justify-center pb-3 opacity-0 group-hover:opacity-100">
                        <span className="bg-orange-500 text-white text-xs font-bold px-4 py-2 rounded-full">
                          View Product
                        </span>
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="p-3">
                      <h4 className="text-sm font-medium text-gray-800 line-clamp-2 leading-snug mb-1.5">
                        {product.name}
                      </h4>
                      <p className="text-lg font-bold text-orange-600">
                        {formatPrice(product.price)}
                      </p>
                      <div className="flex items-center gap-1 mt-1.5">
                        {product.sizes.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded"
                          >
                            {s}
                          </span>
                        ))}
                        {product.sizes.length > 4 && (
                          <span className="text-[10px] text-gray-400">
                            +{product.sizes.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Promo Banners */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              {[
                { icon: "🚚", title: "Fast Delivery", desc: "Nationwide & international shipping" },
                { icon: "", title: "Easy Returns", desc: "7-day return policy" },
                { icon: "💯", title: "Authentic Products", desc: "100% genuine items" },
                { icon: "📞", title: "24/7 Support", desc: "Call us anytime" },
              ].map((promo, i) => (
                <div
                  key={i}
                  className="bg-white rounded-lg p-4 text-center shadow-sm"
                >
                  <div className="text-2xl mb-2">{promo.icon}</div>
                  <p className="font-bold text-sm text-gray-800">
                    {promo.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{promo.desc}</p>
                </div>
              ))}
            </div>
          </main>
              </div>
            </div>
              </motion.div>
            }
          />

          <Route
            path="/products/:slug"
            element={
              <Suspense fallback={<div>Loading product…</div>}>
                <ProductPage
                  products={products}
                  loading={productsLoading}
                  formatPrice={formatPrice}
                  onAddToCart={addProductToCart}
                />
              </Suspense>
            }
          />

          <Route path="/admin" element={<Suspense fallback={<div>Loading admin…</div>}><AdminPanel /></Suspense>} />
          <Route path="/adminlogin" element={<Suspense fallback={<div>Loading admin…</div>}><AdminPanel /></Suspense>} />

          <Route path="/track" element={<TrackPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>

      {/* ─── Cart Drawer ─── */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cart Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-800">
                Shopping Cart ({cartCount})
              </h3>
              <button
                onClick={() => setCartOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                  </svg>
                  <p className="text-lg font-medium">Your cart is empty</p>
                  <p className="text-sm mt-1">Add some amazing products!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item, index) => {
                    const product = products.find(
                      (p) => p.id === item.productId
                    );
                    if (!product) return null;
                    return (
                      <div
                        key={index}
                        className="flex gap-3 bg-gray-50 rounded-lg p-3"
                      >
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          loading="lazy"
                          width="160"
                          height="160"
                          className="w-20 h-20 object-cover rounded-md flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Crect fill='%23f0f0f0' width='80' height='80'/%3E%3C/svg%3E";
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-gray-800 truncate">
                            {product.name}
                          </h4>
                          {(item.size !== "Standard" || item.color !== "Standard") && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              {item.size !== "Standard" && `Size: ${item.size}`}
                              {item.size !== "Standard" && item.color !== "Standard" && " | "}
                              {item.color !== "Standard" && `Color: ${item.color}`}
                            </p>
                          )}
                          <p className="text-sm font-bold text-orange-600 mt-1">
                            {formatPrice(product.price)}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  updateQuantity(index, -1)
                                }
                                className="w-7 h-7 rounded-full bg-white border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold"
                              >
                                −
                              </button>
                              <span className="text-sm font-semibold w-6 text-center">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  updateQuantity(index, 1)
                                }
                                className="w-7 h-7 rounded-full bg-white border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold"
                              >
                                +
                              </button>
                            </div>
                            <button
                              onClick={() => removeFromCart(index)}
                              className="text-red-400 hover:text-red-600 text-xs font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="border-t border-gray-200 p-4 space-y-3">
                <div className="flex justify-between text-lg font-bold text-gray-800">
                  <span>Subtotal:</span>
                  <span className="text-orange-600">
                    {formatPrice(cartTotal)}
                  </span>
                </div>
                <p className="text-xs text-gray-400 text-right -mt-2">
                  Shipping is calculated at checkout
                </p>
                <button
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg transition"
                >
                  CHECKOUT ({formatPrice(cartTotal)})
                </button>
                <button
                  onClick={() => setCartOpen(false)}
                  className="w-full text-orange-500 font-medium text-sm hover:underline text-center"
                >
                  Continue Shopping
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Checkout Modal ─── */}
      {checkoutOpen && !orderPlaced && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-black/50 p-4 pt-8 md:pt-16 overflow-y-auto"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full my-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800">Checkout</h3>
                <button
                  onClick={() => setCheckoutOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Order Summary */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                  Order Summary
                </h4>
                {cart.map((item, i) => {
                  const product = products.find(
                    (p) => p.id === item.productId
                  );
                  if (!product) return null;
                  return (
                    <div
                      key={i}
                      className="flex justify-between text-sm py-1.5 border-b border-gray-100 last:border-b-0"
                    >
                      <span className="text-gray-600">
                        {product.name}
                        {(item.size !== "Standard" || item.color !== "Standard") && (
                          <>
                            {" "}
                            (
                            {[item.size !== "Standard" ? item.size : null, item.color !== "Standard" ? item.color : null]
                              .filter(Boolean)
                              .join(" / ")}
                            )
                          </>
                        )}{" "}
                        × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatPrice(product.price * item.quantity)}
                      </span>
                    </div>
                  );
                })}
                <div className="flex justify-between text-sm pt-3 mt-2 border-t border-gray-200 text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatPrice(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-sm pt-1 text-gray-600">
                  <span>
                    Shipping{selectedShipping ? ` (${selectedShipping.label})` : ""}
                  </span>
                  <span className="font-semibold">
                    {selectedShipping ? formatPrice(shippingFee) : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold pt-2 mt-1 border-t border-gray-200">
                  <span>Total</span>
                  <span className="text-orange-600">
                    {formatPrice(orderTotal)}
                  </span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleCheckout} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.name}
                    onChange={(e) =>
                      setOrderForm((f) => ({
                        ...f,
                        name: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                    placeholder="Enter your full name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={orderForm.phone}
                    onChange={(e) =>
                      setOrderForm((f) => ({
                        ...f,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                    placeholder="e.g. 08012345678"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={orderForm.email}
                    onChange={(e) =>
                      setOrderForm((f) => ({
                        ...f,
                        email: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                    placeholder="your@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Delivery Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={orderForm.address}
                    onChange={(e) =>
                      setOrderForm((f) => ({
                        ...f,
                        address: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm resize-none"
                    placeholder="House address, street name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderForm.city}
                      onChange={(e) =>
                        setOrderForm((f) => ({
                          ...f,
                          city: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                      placeholder="Lagos"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderForm.state}
                      onChange={(e) =>
                        setOrderForm((f) => ({
                          ...f,
                          state: e.target.value,
                        }))
                      }
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm"
                      placeholder="Lagos State"
                    />
                  </div>
                </div>

                {/* Delivery / shipping region */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Delivery Region *
                  </label>
                  <select
                    required
                    value={orderForm.region}
                    onChange={(e) =>
                      setOrderForm((f) => ({
                        ...f,
                        region: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-sm bg-white"
                  >
                    <option value="">Select your delivery region</option>
                    {SHIPPING_GROUPS.map((group) => (
                      <optgroup key={group} label={group}>
                        {SHIPPING_REGIONS.filter((r) => r.group === group).map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label} — {formatPrice(r.fee)}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1.5">
                    {selectedShipping
                      ? `Shipping to ${selectedShipping.label}: ${formatPrice(shippingFee)}`
                      : "Choose where you want your order delivered to see the shipping fee."}
                  </p>
                </div>

                {/* Payment method */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Payment Method *
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("paystack")}
                      className={`w-full text-left rounded-xl border-2 p-3.5 transition flex items-center gap-3 ${
                        paymentMethod === "paystack"
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        paymentMethod === "paystack" ? "border-green-600" : "border-gray-300"
                      }`}>
                        {paymentMethod === "paystack" && <span className="w-2.5 h-2.5 rounded-full bg-green-600" />}
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-bold text-gray-800">Pay Online with Paystack</span>
                        <span className="block text-xs text-gray-500">Card, Bank Transfer, USSD & more — instant confirmation</span>
                      </span>
                      <span className="text-lg">💳</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("delivery")}
                      className={`w-full text-left rounded-xl border-2 p-3.5 transition flex items-center gap-3 ${
                        paymentMethod === "delivery"
                          ? "border-orange-500 bg-orange-50"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        paymentMethod === "delivery" ? "border-orange-500" : "border-gray-300"
                      }`}>
                        {paymentMethod === "delivery" && <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />}
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm font-bold text-gray-800">Pay on Delivery</span>
                        <span className="block text-xs text-gray-500">Pay cash or transfer when your order arrives</span>
                      </span>
                      <span className="text-lg">🚚</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full disabled:opacity-60 text-white font-bold py-3.5 rounded-lg transition text-base mt-2 flex items-center justify-center gap-2 ${
                    paymentMethod === "delivery"
                      ? "bg-orange-500 hover:bg-orange-600"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Processing...
                    </span>
                  ) : paymentMethod === "delivery" ? (
                    <>Place Order — Pay on Delivery · {formatPrice(orderTotal)}</>
                  ) : (
                    <>Pay with Paystack — {formatPrice(orderTotal)}</>
                  )}
                </button>
                <p className="text-center text-xs text-gray-400 mt-2">
                  {paymentMethod === "delivery"
                    ? "🚚 Pay cash or transfer to the delivery agent when your order arrives."
                    : "🔒 Secured by Paystack. Cards, USSD, Bank Transfer & more."}
                </p>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ─── Order Success Modal ─── */}
      {orderPlaced && placedOrder && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              {placedOrder.paymentMethod === "delivery"
                ? "Order Placed! 🎉"
                : placedOrder.paymentStatus === "paid"
                  ? "Payment Confirmed! 🎉"
                  : "Order Placed! 🎉"}
            </h3>
            <p className="text-gray-500 mb-6">
              {placedOrder.paymentMethod === "delivery"
                ? `Thank you for shopping with CHIXAT SLIM FIT! Your order (#${placedOrder.orderNumber}) has been received. Please have your cash ready when our delivery agent arrives — our team will contact you shortly to confirm delivery.`
                : placedOrder.paymentStatus === "paid"
                  ? `Thank you for shopping with CHIXAT SLIM FIT! Your payment has been confirmed and our team will contact you shortly to confirm delivery. Order #${placedOrder.orderNumber}`
                  : `Thank you for shopping with CHIXAT SLIM FIT! Your order (#${placedOrder.orderNumber}) has been placed and payment is being confirmed. Our team will contact you shortly.`}
            </p>
            {placedOrder.paymentMethod === "paystack" && placedOrder.paymentStatus !== "paid" && (
              <div className="mb-6">
                <button
                  onClick={retryPayment}
                  disabled={isSubmitting}
                  className={`w-full disabled:opacity-60 text-white font-bold py-3.5 rounded-lg transition text-base flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700`}
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Retrying…
                    </span>
                  ) : (
                    <>💳 Retry payment — Order #${placedOrder.orderNumber}</>
                  )}
                </button>
                <p className="text-center text-xs text-gray-400 mt-2">
                  Your cart is kept. Retry to complete payment for the same order.
                </p>
              </div>
            )}
            <div className="bg-orange-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-orange-700 font-medium">
                📞 Need help? Call us at:
              </p>
              <p className="text-orange-600 font-bold mt-1">
                +234 911 454 6210
              </p>
            </div>
            <button
              onClick={() => {
                setOrderPlaced(false);
                setPlacedOrder(null);
                setRetryAccessCode(null);
                setCheckoutOpen(false);
                setOrderForm({
                  name: "",
                  phone: "",
                  email: "",
                  address: "",
                  city: "",
                  state: "",
                  region: "",
                });
              }}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg transition"
            >
              Continue Shopping
            </button>
            <button
              onClick={() => {
                setOrderPlaced(false);
                setPlacedOrder(null);
                setRetryAccessCode(null);
                setCheckoutOpen(false);
                navigate("/track");
              }}
              className="w-full mt-2 text-gray-600 hover:text-orange-500 text-sm font-medium transition underline"
            >
              Track Order #{placedOrder?.orderNumber}
            </button>
          </div>
        </div>
      )}

      {/* ─── Footer ─── */}
      <footer
        className="text-white mt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
        style={{ background: "linear-gradient(135deg,#0f0f0f,#1a0a00)" }}
      >
        <div className="max-w-7xl mx-auto px-4 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Brand */}
            <div>
              <h3 className="text-xl font-extrabold mb-3">
                <span className="text-orange-400">CHIXAT</span> SLIM FIT
                <span className="ml-1 text-orange-300">★</span>
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Your trusted source for premium slimming teas, Colombian
                shapewear and nightwear. Transform your body from within — and
                dress the shape you love.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-sm uppercase tracking-wider mb-3 text-orange-400">
                Quick Links
              </h4>
              <ul className="space-y-2">
                <li>
                  <Link
                    to="/shop"
                    className="text-gray-400 hover:text-white text-sm transition"
                  >
                    All Products
                  </Link>
                </li>
                <li>
                  <Link
                    to={categoryPath("tea")}
                    className="text-lime-400 hover:text-white text-sm font-semibold transition inline-flex items-center gap-1"
                  >
                    🍵 Slimming Teas
                  </Link>
                </li>
                <li>
                  <Link
                    to={categoryPath("shapewear")}
                    className="text-gray-400 hover:text-white text-sm transition"
                  >
                    👗 Shapewear — Fajas, Waist Trainers & More
                  </Link>
                </li>
                <li>
                  <Link
                    to={categoryPath("nightwear")}
                    className="text-gray-400 hover:text-white text-sm transition"
                  >
                    🌙 Nightwear — Sleepwear & Loungewear
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-bold text-sm uppercase tracking-wider mb-3 text-orange-400">
                Contact Us
              </h4>
              <div className="space-y-2 text-gray-400 text-sm">
                <p>📞 +234 911 454 6210</p>
                <p> info@chixatslimfit.com</p>
                <p>📍 Lagos, Nigeria</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 mt-8 pt-6 text-center text-gray-500 text-sm">
            © 2026 <span className="text-orange-400 font-bold">CHIXAT SLIM FIT</span>. All rights reserved.
          </div>
        </div>
      </footer>

      {/* ─── Sticky footer + AI shopping assistant ─── */}
      <ChatWidget
        open={chatOpen && !isAdminRoute}
        onClose={closeChat}
        products={products}
        formatPrice={formatPrice}
      />
      <StickyFooter chatOpen={chatOpen && !isAdminRoute} onChatToggle={toggleChat} />

      {/* ─── Global Styles ─── */}
      <style>{`
        @keyframes slide-in {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
