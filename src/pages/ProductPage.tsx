import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Phone,
  Shield,
  Truck,
  RotateCcw,
  Leaf,
  ChevronRight,
} from "lucide-react";
import type { Product } from "../lib/types";
import {
  CATEGORY_GROUPS,
  categoryPath,
  getCategoryGroupId,
} from "../lib/categories";
import { findProductBySlug, productPath } from "../lib/slug";

interface ProductPageProps {
  products: Product[];
  loading: boolean;
  formatPrice: (n: number) => string;
  onAddToCart: (product: Product, size: string, color: string) => void;
}

const SITE_URL = "https://www.chixatslimfit.com";
const FALLBACK_IMAGE =
  "https://i.ibb.co/8gjKgGTd/Gemini-Generated-Image-rgmwfhrgmwfhrgmw-1.png";

function setMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
  return el;
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = href;
}

export default function ProductPage({
  products,
  loading,
  formatPrice,
  onAddToCart,
}: ProductPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const product = useMemo(() => findProductBySlug(products, slug), [products, slug]);

  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");

  // Reset selectors whenever the product changes (related product navigation).
  useEffect(() => {
    setImageIndex(0);
    setSize("");
    setColor("");
  }, [slug]);

  const groupId = product ? getCategoryGroupId(product.category) : "shapewear";
  const group = CATEGORY_GROUPS.find((g) => g.id === groupId)!;

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          getCategoryGroupId(p.category) === getCategoryGroupId(product.category)
      )
      .slice(0, 4);
  }, [products, product]);

  // ── SEO: title, description, canonical, Open Graph, Product JSON-LD ──
  useEffect(() => {
    if (!product) return;
    const url = `${SITE_URL}${productPath(product)}`;
    const image = product.images?.[0] || FALLBACK_IMAGE;
    const description =
      `${product.name} — ${product.description}`.slice(0, 158) +
      " Shop authentic ChixatSlim products with fast nationwide delivery.";

    document.title = `${product.name} — ${group.name} | CHIXAT SLIM FIT`;
    setMeta('meta[name="description"]', { name: "description", content: description });
    setMeta('meta[property="og:title"]', {
      property: "og:title",
      content: `${product.name} | CHIXAT SLIM FIT`,
    });
    setMeta('meta[property="og:description"]', {
      property: "og:description",
      content: description,
    });
    setMeta('meta[property="og:type"]', { property: "og:type", content: "product" });
    setMeta('meta[property="og:url"]', { property: "og:url", content: url });
    setMeta('meta[property="og:image"]', { property: "og:image", content: image });
    setMeta('meta[name="twitter:title"]', {
      name: "twitter:title",
      content: `${product.name} | CHIXAT SLIM FIT`,
    });
    setMeta('meta[name="twitter:description"]', {
      name: "twitter:description",
      content: description,
    });
    setMeta('meta[name="twitter:image"]', { name: "twitter:image", content: image });
    setMeta('meta[property="product:price:amount"]', {
      property: "product:price:amount",
      content: String(product.price),
    });
    setMeta('meta[property="product:price:currency"]', {
      property: "product:price:currency",
      content: "NGN",
    });
    upsertCanonical(url);

    const jsonLdId = "product-json-ld";
    document.getElementById(jsonLdId)?.remove();
    const script = document.createElement("script");
    script.id = jsonLdId;
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image: product.images,
      sku: String(product.id),
      brand: { "@type": "Brand", name: "CHIXAT SLIM FIT" },
      category: group.name,
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "NGN",
        price: product.price,
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: "CHIXAT SLIM FIT" },
      },
    });
    document.head.appendChild(script);

    return () => {
      document.getElementById(jsonLdId)?.remove();
    };
  }, [product, group.name]);

  // ── Loading / not found states ──
  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        {loading ? (
          <p className="text-gray-500 text-lg">Loading product…</p>
        ) : (
          <>
            <p className="text-6xl mb-4">🔍</p>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">
              Product not found
            </h1>
            <p className="text-gray-500 mb-6">
              The product “{slug}” may have been removed or renamed.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-full transition"
            >
              <ArrowLeft size={16} /> Back to Shop
            </Link>
          </>
        )}
      </div>
    );
  }

  const colorMap: Record<string, string> = {
    Black: "bg-black",
    Skin: "bg-amber-200",
    White: "bg-white",
    Nude: "bg-amber-100",
    Pink: "bg-pink-300",
    Red: "bg-red-500",
    Purple: "bg-purple-500",
  };

  return (
    <div className="bg-white">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-7xl mx-auto px-4 pt-5 pb-2 flex items-center gap-1.5 text-xs text-gray-500 flex-wrap"
      >
        <Link to="/" className="hover:text-orange-600 transition">
          Home
        </Link>
        <ChevronRight size={13} />
        <Link to="/shop" className="hover:text-orange-600 transition">
          Shop
        </Link>
        <ChevronRight size={13} />
        <Link
          to={categoryPath(group.id)}
          className="hover:text-orange-600 transition"
        >
          {group.name}
        </Link>
        <ChevronRight size={13} />
        <span className="text-gray-800 font-semibold line-clamp-1" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-14">
          {/* Image Gallery */}
          <div>
            <div className="aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 relative">
              <img
                src={product.images[imageIndex] || FALLBACK_IMAGE}
                alt={`${product.name}${product.badge ? ` — ${product.badge}` : ""}`}
                width="1000"
                height="1000"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect fill='%23f0f0f0' width='400' height='400'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='18'%3EImage%3C/text%3E%3C/svg%3E";
                }}
              />
              {product.badge && (
                <span className="absolute top-4 left-4 bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                  {product.badge}
                </span>
              )}
              <span
                className={`absolute bottom-4 left-4 text-[11px] font-bold text-white px-3 py-1 rounded-full ${
                  groupId === "tea"
                    ? "bg-green-600"
                    : groupId === "nightwear"
                      ? "bg-purple-600"
                      : "bg-orange-500"
                }`}
              >
                {group.emoji} {group.name}
              </span>
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setImageIndex(i)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 transition ${
                      i === imageIndex
                        ? "border-orange-500 ring-2 ring-orange-200"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    aria-label={`View image ${i + 1} of ${product.name}`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} - view ${i + 1}`}
                      loading="lazy"
                      width="160"
                      height="160"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect fill='%23f0f0f0' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23ccc' font-size='10'%3EImg%3C/text%3E%3C/svg%3E";
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Link
                to={categoryPath(group.id)}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full transition ${
                  groupId === "tea"
                    ? "bg-green-50 text-green-700 hover:bg-green-100"
                    : groupId === "nightwear"
                      ? "bg-purple-50 text-purple-700 hover:bg-purple-100"
                      : "bg-orange-50 text-orange-600 hover:bg-orange-100"
                }`}
              >
                {groupId === "tea" ? <Leaf size={12} /> : null}
                {group.name}
              </Link>
              <span className="text-xs text-gray-400">· {product.category}</span>
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-3">
              {product.name}
            </h1>

            <div className="flex items-center gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <svg
                  key={n}
                  className={`w-4 h-4 ${n <= 5 ? "text-amber-400" : "text-gray-200"}`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.447a1 1 0 00-.364 1.118l1.286 3.958c.3.921-.755 1.688-1.539 1.118l-3.368-2.447a1 1 0 00-1.176 0l-3.368 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.958a1 1 0 00-.364-1.118L2.063 9.385c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.958z" />
                </svg>
              ))}
              <span className="text-xs text-gray-500 ml-1">4.9 · Verified customers</span>
            </div>

            <p className="text-3xl md:text-4xl font-black text-orange-600 mb-5">
              {formatPrice(product.price)}
            </p>

            <div className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">
                Description
              </h2>
              <p className="text-[15px] text-gray-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* Size Selector */}
            {product.sizes.length > 0 ? (
              <div className="mb-5">
                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Size:{" "}
                  <span className="text-orange-600 font-bold">
                    {size || "Select a size"}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={`min-w-[46px] px-3 py-2 text-sm font-semibold rounded-lg border-2 transition ${
                        size === s
                          ? "border-orange-500 bg-orange-50 text-orange-600"
                          : "border-gray-200 text-gray-600 hover:border-gray-400"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mb-5 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
                Ready to order — no size selection required.
              </div>
            )}

            {/* Color Selector */}
            {product.colors.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-semibold text-gray-800 mb-2">
                  Color:{" "}
                  <span className="text-orange-600 font-bold">
                    {color || "Select a color"}
                  </span>
                </p>
                <div className="flex gap-3">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      title={c}
                      aria-label={`Select color ${c}`}
                      aria-pressed={color === c}
                      className={`w-10 h-10 rounded-full border-2 transition flex items-center justify-center ${
                        color === c
                          ? "border-orange-500 ring-2 ring-orange-300"
                          : "border-gray-300"
                      } ${colorMap[c] || "bg-gray-200"}`}
                    >
                      {color === c && (
                        <Check
                          size={16}
                          className={
                            c === "White" || c === "Nude" || c === "Skin"
                              ? "text-gray-900"
                              : "text-white drop-shadow"
                          }
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Add to Cart */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <button
                onClick={() => onAddToCart(product, size, color)}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-6 rounded-xl transition text-base flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                </svg>
                ADD TO CART
              </button>
              <a
                href="tel:+2349114546210"
                className="inline-flex items-center justify-center gap-2 border-2 border-gray-200 hover:border-orange-300 hover:text-orange-600 text-gray-700 font-bold px-6 py-4 rounded-xl transition text-sm"
              >
                <Phone size={16} /> Call to Order
              </a>
            </div>

            {/* Trust strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-gray-100 pt-5">
              {[
                { icon: Truck, title: "Fast Delivery", desc: "Nationwide & international" },
                { icon: Shield, title: "100% Authentic", desc: "Genuine products" },
                { icon: RotateCcw, title: "Easy Returns", desc: "7-day return policy" },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-2.5">
                  <Icon size={18} className="text-orange-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-gray-800">{title}</p>
                    <p className="text-[11px] text-gray-500">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 md:mt-24 pt-10 border-t border-gray-100">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="text-green-600 font-bold text-xs uppercase tracking-widest">
                  You may also like
                </span>
                <h2 className="font-display text-2xl md:text-3xl font-black text-gray-900 mt-1">
                  More {group.name}
                </h2>
              </div>
              <Link
                to={categoryPath(group.id)}
                className="inline-flex items-center gap-1 text-sm font-bold text-orange-600 hover:text-orange-700 transition"
              >
                View All <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((p) => (
                <Link
                  key={p.id}
                  to={productPath(p)}
                  className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 block"
                >
                  <div className="relative aspect-square bg-gray-50 overflow-hidden">
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      loading="lazy"
                      width="500"
                      height="500"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-3.5">
                    <h3 className="text-sm font-bold text-gray-900 line-clamp-2 mb-1.5">
                      {p.name}
                    </h3>
                    <p className="text-orange-600 font-black">{formatPrice(p.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10">
          <Link
            to={categoryPath(group.id)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-orange-600 transition"
          >
            <ArrowLeft size={15} /> Back to {group.name}
          </Link>
        </div>
      </div>
    </div>
  );
}
