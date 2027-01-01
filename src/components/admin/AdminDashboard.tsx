import { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  setDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  LogOut,
  Trash2,
  Edit3,
  Image,
  Video,
  X,
  ChevronRight,
  Upload,
  ShoppingCart,
  FileText,
  ChevronLeft,
} from "lucide-react";

interface Product {
  id: number;
  name: string;
  price: number;
  sizes: string[];
  colors: string[];
  images: string[];
  category: string;
  badge?: string;
  description: string;
  videoUrl?: string;
}

type Page = "dashboard" | "products" | "add-product" | "edit-product" | "orders" | "order-detail";

import { CATEGORY_OPTIONS } from "../../lib/categories";
import { FALLBACK_PRODUCTS } from "../../lib/catalog";

// Legacy/seed categories kept for backwards compatibility with existing products
const DEFAULT_CATEGORIES = [
  "Faja",
  "Tummy Control",
  "Shorts",
  "Wraps",
  "Waist Trainer",
  "Body Shaper",
  "Teas",
  "Nightwear",
];

const CATEGORY_GROUPS_FOR_SELECT = [
  ...CATEGORY_OPTIONS,
  ...(DEFAULT_CATEGORIES.filter(
    (c) => !CATEGORY_OPTIONS.some((g) => g.options.includes(c))
  ).length > 0
    ? [
        {
          group: "Other / Legacy",
          options: DEFAULT_CATEGORIES.filter(
            (c) => !CATEGORY_OPTIONS.some((g) => g.options.includes(c))
          ),
        },
      ]
    : []),
];

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];
const COLOR_OPTIONS = ["Black", "Skin", "White", "Nude", "Beige"];

interface NewProductForm {
  name: string;
  price: string;
  category: string;
  description: string;
  badge: string;
  sizes: string[];
  colors: string[];
  images: string[];
  videoUrl: string;
}

const emptyForm: NewProductForm = {
  name: "",
  price: "",
  category: "",
  description: "",
  badge: "",
  sizes: [],
  colors: [],
  images: [""],
  videoUrl: "",
};

const menuItems: { id: Page; label: string; icon: typeof Package }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "add-product", label: "Add New", icon: PlusCircle },
  { id: "orders", label: "Orders", icon: ShoppingCart },
];

export default function AdminDashboard() {
  const [page, setPage] = useState<Page>("dashboard");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<NewProductForm>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [seedLoading, setSeedLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [statusSaving, setStatusSaving] = useState<string | null>(null);

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "slimfit_products"), orderBy("name"));
      const snap = await getDocs(q);
      const list: Product[] = [];
      snap.forEach((d) => {
        const data = d.data() as Omit<Product, "id">;
        list.push({ id: Number(d.id), ...data });
      });
      setProducts(list);
    } catch {
      showMessage("Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const q = query(collection(db, "slimfit_orders"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list: any[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      setOrders(list);
    } catch {
      showMessage("Failed to load orders", "error");
    } finally {
      setOrdersLoading(false);
    }
  };

  const seedProducts = async () => {
    setSeedLoading(true);
    try {
      const existing = await getDocs(collection(db, "slimfit_products"));
      if (!existing.empty) {
        showMessage("Products already exist in Firestore", "error");
        setSeedLoading(false);
        return;
      }

      const hardcoded = FALLBACK_PRODUCTS;

      for (const p of hardcoded) {
        await setDoc(doc(db, "slimfit_products", String(p.id)), p);
      }

      showMessage("Products seeded successfully", "success");
      loadProducts();
    } catch {
      showMessage("Failed to seed products", "error");
    } finally {
      setSeedLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const validImages = form.images.filter((url) => url.trim() !== "");

    if (!form.name || !form.price || !form.category) {
      showMessage("Name, price, and category are required", "error");
      setSaving(false);
      return;
    }

    const isEditing = editingProduct !== null;
    const productId = isEditing ? editingProduct.id : (products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1);

    try {
      await setDoc(doc(db, "slimfit_products", String(productId)), {
        name: form.name,
        price: Number(form.price),
        category: form.category,
        description: form.description,
        badge: form.badge || "",
        sizes: form.sizes,
        colors: form.colors,
        images: validImages.length > 0 ? validImages : [],
        videoUrl: form.videoUrl || "",
      });

      showMessage(isEditing ? "Product updated successfully" : "Product added successfully", "success");
      setForm({ ...emptyForm });
      setEditingProduct(null);
      setPage("products");
      loadProducts();
    } catch {
      showMessage("Failed to save product", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      price: String(product.price),
      category: product.category,
      description: product.description,
      badge: product.badge || "",
      sizes: product.sizes || [],
      colors: product.colors || [],
      images: product.images?.length ? product.images : [""],
      videoUrl: product.videoUrl || "",
    });
    setPage("edit-product");
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm("Delete this product permanently?")) return;
    setDeleting(productId);
    try {
      await deleteDoc(doc(db, "slimfit_products", String(productId)));
      showMessage("Product deleted", "success");
      loadProducts();
    } catch {
      showMessage("Failed to delete product", "error");
    } finally {
      setDeleting(null);
    }
  };

  const updateOrderStatus = async (orderNumber: string, status: string) => {
    setStatusSaving(orderNumber);
    try {
      const user = auth.currentUser;
      if (!user) {
        showMessage("Not authenticated", "error");
        setStatusSaving(null);
        return;
      }
      const idToken = await user.getIdToken();
      const res = await fetch("/api/orders/status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ orderNumber, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.error || "Failed to update status", "error");
        setStatusSaving(null);
        return;
      }
      showMessage(`Order status updated to ${status}`, "success");
      loadOrders();
    } catch {
      showMessage("Failed to update status", "error");
    } finally {
      setStatusSaving(null);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const toggleArrayField = (field: "sizes" | "colors", value: string) => {
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value)
        ? f[field].filter((v) => v !== value)
        : [...f[field], value],
    }));
  };

  const updateImageUrl = (index: number, value: string) => {
    const updated = [...form.images];
    updated[index] = value;
    setForm((f) => ({ ...f, images: updated }));
  };

  const Icon = menuItems.find((m) => m.id === page)?.icon || LayoutDashboard;

  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.toLowerCase();
    const matchSearch =
      order.orderNumber?.toLowerCase().includes(search) ||
      order.customer?.name?.toLowerCase().includes(search) ||
      order.customer?.phone?.includes(search);
    const matchStatus =
      orderStatusFilter === "all" || order.orderStatus === orderStatusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* Toast */}
      {message && (
        <div
          className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-slide-in ${
            message.type === "success"
              ? "bg-green-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-60" : "w-16"
        } bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-200 sticky top-0 h-screen`}
      >
        {/* Logo */}
        <div className="h-14 flex items-center gap-2 px-4 border-b border-gray-800">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Package size={16} className="text-white" />
          </div>
          {sidebarOpen && (
            <span className="text-white font-bold text-sm whitespace-nowrap">
              <span className="text-orange-400">CHIXAT</span> Admin
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 space-y-1 px-2">
          {menuItems.map((item) => {
            const ItemIcon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-orange-500/20 text-orange-400"
                    : "text-gray-400 hover:text-white hover:bg-gray-800"
                }`}
              >
                <ItemIcon size={18} className="flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Toggle & Logout */}
        <div className="border-t border-gray-800 p-2 space-y-1">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-500 hover:text-white hover:bg-gray-800 transition"
          >
            <ChevronRight
              size={16}
              className={`transition-transform ${sidebarOpen ? "rotate-180" : ""}`}
            />
            {sidebarOpen && <span>Collapse</span>}
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition"
          >
            <LogOut size={18} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto min-h-screen">
        {/* Top bar */}
        <header className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Icon size={20} className="text-orange-400" />
            <h2 className="text-white font-bold text-base capitalize">
              {page === "add-product" ? "Add New Product" : page}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {page === "products" && products.length > 0 && (
              <button
                onClick={seedProducts}
                disabled={seedLoading}
                className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
              >
                <Upload size={14} />
                {seedLoading ? "Seeding..." : "Seed Products"}
              </button>
            )}
            <span className="text-gray-500 text-xs">
              {auth.currentUser?.email}
            </span>
          </div>
        </header>

        <div className="p-6">
          {/* ─── DASHBOARD ─── */}
          {page === "dashboard" && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Products", value: products.length, icon: Package, color: "bg-orange-500" },
                  { label: "Categories", value: new Set(products.map((p) => p.category)).size, icon: LayoutDashboard, color: "bg-blue-500" },
                  { label: "With Badges", value: products.filter((p) => p.badge).length, icon: Image, color: "bg-green-500" },
                  { label: "Has Video", value: products.filter((p) => p.videoUrl).length, icon: Video, color: "bg-purple-500" },
                ].map((stat) => {
                  const StatIcon = stat.icon;
                  return (
                    <div key={stat.label} className="bg-gray-900 rounded-xl border border-gray-800 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-gray-400 text-sm">{stat.label}</p>
                        <div className={`w-9 h-9 ${stat.color} rounded-lg flex items-center justify-center`}>
                          <StatIcon size={16} className="text-white" />
                        </div>
                      </div>
                      <p className="text-white text-2xl font-bold">{stat.value}</p>
                    </div>
                  );
                })}
              </div>

              {/* Seed - shown when no products */}
              {products.length === 0 && !loading && (
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 text-center">
                  <Package size={48} className="text-gray-700 mx-auto mb-4" />
                  <h3 className="text-white text-lg font-bold mb-2">No Products Yet</h3>
                  <p className="text-gray-400 text-sm mb-6 max-w-md mx-auto">
                    Your Firestore database is empty. Click below to import all
                    products from the website into the{" "}
                    <code className="text-orange-400">slimfit_products</code>{" "}
                    collection.
                  </p>
                  <button
                    onClick={seedProducts}
                    disabled={seedLoading}
                    className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-700 text-white font-bold px-6 py-3 rounded-lg text-sm transition inline-flex items-center gap-2"
                  >
                    <Upload size={18} />
                    {seedLoading ? "Importing..." : "Seed Products from Website"}
                  </button>
                </div>
              )}

              {/* Products quick list */}
              {products.length > 0 && (
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-white font-bold">Recent Products</h3>
                    <button
                      onClick={() => setPage("products")}
                      className="text-orange-400 hover:text-orange-300 text-sm"
                    >
                      View All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {products.slice(0, 6).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 bg-gray-800 rounded-lg p-3"
                      >
                        {p.images?.[0] ? (
                          <img
                            src={p.images[0]}
                            alt=""
                            className="w-10 h-10 rounded object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-700 rounded flex items-center justify-center flex-shrink-0">
                            <Package size={16} className="text-gray-500" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-white text-sm font-medium truncate">
                            {p.name}
                          </p>
                          <p className="text-orange-400 text-xs font-semibold">
                            ₦{p.price.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── PRODUCTS TABLE ─── */}
          {page === "products" && (
            <>
              {loading ? (
                <div className="text-center py-20">
                  <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">Loading products...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-20 bg-gray-900 rounded-xl border border-gray-800">
                  <Package size={40} className="text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm mb-4">
                    No products in Firestore yet.
                  </p>
                  <button
                    onClick={seedProducts}
                    disabled={seedLoading}
                    className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-700 text-white font-bold px-5 py-2.5 rounded-lg text-sm transition"
                  >
                    {seedLoading ? "Seeding..." : "Seed Products from Website"}
                  </button>
                </div>
              ) : (
                <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                          <th className="text-left px-4 py-3 font-semibold">ID</th>
                          <th className="text-left px-4 py-3 font-semibold">Image</th>
                          <th className="text-left px-4 py-3 font-semibold">Name</th>
                          <th className="text-left px-4 py-3 font-semibold">Category</th>
                          <th className="text-right px-4 py-3 font-semibold">Price</th>
                          <th className="text-center px-4 py-3 font-semibold">Sizes</th>
                          <th className="text-center px-4 py-3 font-semibold">Colors</th>
                          <th className="text-right px-4 py-3 font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((p) => (
                          <tr
                            key={p.id}
                            className="border-b border-gray-800 hover:bg-gray-800/50 transition"
                          >
                            <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                              {p.id}
                            </td>
                            <td className="px-4 py-3">
                              {p.images && p.images[0] ? (
                                <img
                                  src={p.images[0]}
                                  alt=""
                                  className="w-10 h-10 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center">
                                  <Image size={16} className="text-gray-600" />
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-white font-medium max-w-[200px] truncate">
                              {p.name}
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-full text-xs font-semibold">
                                {p.category}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-white text-right font-semibold">
                              ₦{p.price.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-400 text-xs">
                              {p.sizes?.length || 0}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-400 text-xs">
                              {p.colors?.length || 0}
                            </td>
                            <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEditProduct(p)}
                                className="text-blue-400 hover:text-blue-300 p-1.5 rounded-lg hover:bg-blue-500/10 transition"
                              >
                                <Edit3 size={15} />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                disabled={deleting === p.id}
                                className="text-red-400 hover:text-red-300 disabled:opacity-50 p-1.5 rounded-lg hover:bg-red-500/10 transition"
                              >
                                {deleting === p.id ? (
                                  <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Trash2 size={15} />
                                )}
                              </button>
                            </div>
                          </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ─── ADD PRODUCT ─── */}
          {page === "add-product" && (
            <div className="max-w-2xl">
              <form onSubmit={handleAddProduct} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                      placeholder="e.g. Colombian Faja - Premium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Price (₦) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={form.price}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, price: e.target.value }))
                      }
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                      placeholder="60000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Category *
                    </label>
                    <select
                      required
                      value={form.category}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, category: e.target.value }))
                      }
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-orange-400 text-sm"
                    >
                      <option value="">Select category</option>
                      {CATEGORY_GROUPS_FOR_SELECT.map((g) => (
                        <optgroup key={g.group} label={g.group}>
                          {g.options.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Badge
                    </label>
                    <input
                      type="text"
                      value={form.badge}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, badge: e.target.value }))
                      }
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                      placeholder="e.g. Best Seller"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm resize-none"
                    placeholder="Product description..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Sizes
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleArrayField("sizes", size)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          form.sizes.includes(size)
                            ? "bg-orange-500 border-orange-500 text-white"
                            : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Colors
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleArrayField("colors", color)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          form.colors.includes(color)
                            ? "bg-orange-500 border-orange-500 text-white"
                            : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-1.5">
                    <Image size={14} /> Image URLs
                  </label>
                  {form.images.map((url, i) => (
                    <div key={i} className="flex gap-2 mb-2">
                      <input
                        type="url"
                        value={url}
                        onChange={(e) => updateImageUrl(i, e.target.value)}
                        className="flex-1 px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                        placeholder="https://i.ibb.co/..."
                      />
                      {form.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (form.images.length <= 1) return;
                            setForm((f) => ({
                              ...f,
                              images: f.images.filter((_, j) => j !== i),
                            }));
                          }}
                          className="text-red-400 hover:text-red-300 px-2"
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, images: [...f.images, ""] }))
                    }
                    className="text-orange-400 hover:text-orange-300 text-sm flex items-center gap-1 mt-1"
                  >
                    <PlusCircle size={14} /> Add another image
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
                    <Video size={14} /> Video URL
                  </label>
                  <input
                    type="url"
                    value={form.videoUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, videoUrl: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-orange-500 hover:bg-orange-600 disabled:bg-orange-700 text-white font-bold px-6 py-2.5 rounded-lg text-sm transition"
                  >
                    {saving ? "Saving..." : "Publish Product"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...emptyForm });
                      setPage("products");
                    }}
                    className="text-gray-400 hover:text-white px-4 py-2.5 text-sm transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ─── EDIT PRODUCT ─── */}
          {page === "edit-product" && editingProduct && (
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-6">
                <Edit3 size={20} className="text-blue-400" />
                <div>
                  <h3 className="text-white font-bold text-lg">Edit Product</h3>
                  <p className="text-gray-400 text-xs">
                    Editing: {editingProduct.name}
                  </p>
                </div>
              </div>
              <form onSubmit={handleAddProduct} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text" required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Price (₦) *
                    </label>
                    <input
                      type="number" required min={0}
                      value={form.price}
                      onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">
                      Category *
                    </label>
                    <select
                      required value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-orange-400 text-sm"
                    >
                      <option value="">Select category</option>
                      {CATEGORY_GROUPS_FOR_SELECT.map((g) => (
                        <optgroup key={g.group} label={g.group}>
                          {g.options.map((c) => (<option key={c} value={c}>{c}</option>))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-1">Badge</label>
                    <input type="text" value={form.badge}
                      onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                      placeholder="e.g. Best Seller"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-1">Description</label>
                  <textarea rows={3} value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Sizes</label>
                  <div className="flex flex-wrap gap-2">
                    {SIZE_OPTIONS.map((size) => (
                      <button key={size} type="button"
                        onClick={() => toggleArrayField("sizes", size)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${form.sizes.includes(size) ? "bg-orange-500 border-orange-500 text-white" : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"}`}
                      >{size}</button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Colors</label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_OPTIONS.map((color) => (
                      <button key={color} type="button"
                        onClick={() => toggleArrayField("colors", color)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${form.colors.includes(color) ? "bg-orange-500 border-orange-500 text-white" : "bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500"}`}
                      >{color}</button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-1.5"><Image size={14} /> Image URLs</label>
                  {form.images.map((url, i) => (
                    <div key={i} className="flex gap-2 mb-2">
                      <input type="url" value={url}
                        onChange={(e) => { const u = [...form.images]; u[i] = e.target.value; setForm((f) => ({ ...f, images: u })); }}
                        className="flex-1 px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                        placeholder="https://i.ibb.co/..."
                      />
                      {form.images.length > 1 && (
                        <button type="button" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, j) => j !== i) }))}
                          className="text-red-400 hover:text-red-300 px-2"><X size={18} /></button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => setForm((f) => ({ ...f, images: [...f.images, ""] }))}
                    className="text-orange-400 hover:text-orange-300 text-sm flex items-center gap-1 mt-1">
                    <PlusCircle size={14} /> Add another image
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-1 flex items-center gap-1.5"><Video size={14} /> Video URL</label>
                  <input type="url" value={form.videoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={saving}
                    className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-lg text-sm transition"
                  >
                    {saving ? "Saving..." : "Update Product"}
                  </button>
                  <button type="button"
                    onClick={() => { setForm({ ...emptyForm }); setEditingProduct(null); setPage("products"); }}
                    className="text-gray-400 hover:text-white px-4 py-2.5 text-sm transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* ─── ORDERS LIST ─── */}
        {page === "orders" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShoppingCart size={20} className="text-orange-400" />
                <h2 className="text-white font-bold text-lg">Orders</h2>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search order #, name, phone…"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-64 px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-400 text-sm"
                />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-orange-400 text-sm"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {ordersLoading ? (
              <div className="text-center py-20">
                <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Loading orders...</p>
              </div>
            ) : (
              <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                        <th className="text-left px-4 py-3 font-semibold">Order #</th>
                        <th className="text-left px-4 py-3 font-semibold">Customer</th>
                        <th className="text-left px-4 py-3 font-semibold">Phone</th>
                        <th className="text-right px-4 py-3 font-semibold">Total</th>
                        <th className="text-center px-4 py-3 font-semibold">Status</th>
                        <th className="text-center px-4 py-3 font-semibold">Payment</th>
                        <th className="text-right px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-b border-gray-800 hover:bg-gray-800/50 transition"
                        >
                          <td className="px-4 py-3 text-gray-300 font-mono text-xs font-medium">
                            {order.orderNumber}
                          </td>
                          <td className="px-4 py-3 text-white max-w-[160px] truncate">
                            {order.customer?.name || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-400 text-sm">
                            {order.customer?.phone || "—"}
                          </td>
                          <td className="px-4 py-3 text-white text-right font-semibold">
                            ₦{(order.totals?.total || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                order.orderStatus === "delivered"
                                  ? "bg-green-500/10 text-green-400"
                                  : order.orderStatus === "shipped"
                                    ? "bg-blue-500/10 text-blue-400"
                                    : order.orderStatus === "processing"
                                      ? "bg-orange-500/10 text-orange-400"
                                      : order.orderStatus === "cancelled"
                                        ? "bg-red-500/10 text-red-400"
                                        : "bg-gray-500/10 text-gray-400"
                              }`}
                            >
                              {order.orderStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center text-gray-400 text-sm">
                            {order.paymentStatus || "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setSelectedOrder(order)}
                                className="text-blue-400 hover:text-blue-300 p-1.5 rounded-lg hover:bg-blue-500/10 transition"
                              >
                                <FileText size={15} />
                              </button>
                              <select
                                value={order.orderStatus}
                                onChange={(e) =>
                                  updateOrderStatus(order.orderNumber, e.target.value)
                                }
                                disabled={statusSaving === order.orderNumber}
                                className="px-2 py-1 bg-gray-800 border border-gray-700 rounded-md text-xs text-gray-300 focus:outline-none focus:border-orange-400 disabled:opacity-50"
                              >
                                {["pending", "processing", "shipped", "delivered", "cancelled"].map(
                                  (s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                            No orders found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── ORDER DETAIL ─── */}
        {page === "order-detail" && selectedOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <button
                onClick={() => { setSelectedOrder(null); setPage("orders"); }}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition"
              >
                <ChevronLeft size={16} /> Back to Orders
              </button>
              <h2 className="text-white font-bold text-lg">
                Order #{selectedOrder.orderNumber}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
                <h3 className="text-white font-bold mb-4">Order Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Order number</span>
                    <span className="text-white font-mono">{selectedOrder.orderNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Customer</span>
                    <span className="text-white">{selectedOrder.customer?.name || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Phone</span>
                    <span className="text-white">{selectedOrder.customer?.phone || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Email</span>
                    <span className="text-white">{selectedOrder.customer?.email || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Region</span>
                    <span className="text-white">{selectedOrder.customer?.region || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Payment method</span>
                    <span className="text-white">{selectedOrder.paymentMethod || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Payment status</span>
                    <span className="text-white">{selectedOrder.paymentStatus || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Order status</span>
                    <span className="text-white">{selectedOrder.orderStatus || "—"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Subtotal</span>
                    <span className="text-white">₦{(selectedOrder.totals?.subtotal || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Shipping</span>
                    <span className="text-white">₦{(selectedOrder.totals?.shippingFee || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-2 border-t border-gray-800">
                    <span className="text-gray-300">Total</span>
                    <span className="text-orange-400">₦{(selectedOrder.totals?.total || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
                <h3 className="text-white font-bold mb-4">Shipping Address</h3>
                <p className="text-gray-300 text-sm whitespace-pre-line">
                  {selectedOrder.customer?.address || "—"}
                </p>
                <p className="text-gray-300 text-sm mt-2">
                  {selectedOrder.customer?.city || "—"}, {selectedOrder.customer?.state || "—"}
                </p>
              </div>
            </div>

            <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
              <h3 className="text-white font-bold mb-4">Items</h3>
              <div className="space-y-3">
                {(selectedOrder.items || []).map((item: any, i: number) => (
                  <div key={i} className="flex gap-3 bg-gray-800 rounded-lg p-3">
                    {item.images?.[0] ? (
                      <img src={item.images[0]} alt="" className="w-12 h-12 rounded object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-12 h-12 bg-gray-700 rounded flex items-center justify-center flex-shrink-0">
                        <Package size={14} className="text-gray-500" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">
                        {item.productName || item.product || "Product"}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {item.size ? `Size: ${item.size}` : ""}
                        {item.size && item.color ? " · " : ""}
                        {item.color ? `Color: ${item.color}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-white text-sm font-semibold">
                        ₦{(item.subtotal || 0).toLocaleString()}
                      </p>
                      <p className="text-gray-400 text-xs">× {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
              <h3 className="text-white font-bold mb-4">Status History</h3>
              <div className="space-y-3">
                {(selectedOrder.statusHistory || []).map((h: any, i: number) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <span className="text-gray-500 w-20">{new Date(h.timestamp).toLocaleString()}</span>
                    <span className="text-white">{h.status}</span>
                    <span className="text-gray-400">{h.note || ""}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
              <h3 className="text-white font-bold mb-4">Update Status</h3>
              <select
                value={selectedOrder.orderStatus}
                onChange={(e) =>
                  updateOrderStatus(selectedOrder.orderNumber, e.target.value)
                }
                disabled={statusSaving === selectedOrder.orderNumber}
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-orange-400 text-sm disabled:opacity-50"
              >
                {["pending", "processing", "shipped", "delivered", "cancelled"].map(
                  (s) => (
                    <option key={s} value={s}>{s}</option>
                  )
                )}
              </select>
              {statusSaving === selectedOrder.orderNumber && (
                <p className="text-orange-400 text-xs mt-2">Updating…</p>
              )}
            </div>
          </div>
        )}
      </main>

      <style>{`
        .animate-slide-in {
          animation: slideIn 0.3s ease-out;
        }
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
