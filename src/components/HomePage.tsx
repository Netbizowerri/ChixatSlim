import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  Zap, Shield, Star, TrendingDown, Heart, CheckCircle, BadgeCheck,
  ArrowRight, Flame, Users, Package, ChevronLeft, ChevronRight, Leaf, Moon, Sparkles, Quote,
} from "lucide-react";
import type { Product } from "../lib/types";
import { CATEGORY_GROUPS, categoryPath, getCategoryGroupId } from "../lib/categories";
import { productPath } from "../lib/slug";

interface HomePageProps {
  products: Product[];
  formatPrice: (n: number) => string;
}

function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

interface Testimonial {
  name: string;
  city: string;
  text: string;
  stars: number;
  product: string;
  result?: string;
  before?: string;
  after?: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Adaeze M.", city: "Lagos",
    text: "The slimming tea combo is everything! I lost 2 dress sizes in 6 weeks and my belly fat melted away. I pair it with the Colombian Faja — unmatched results.",
    stars: 5, product: "Full Combo (4 Different Products)", result: "2 dress sizes in 6 weeks",
    before: "Size 16", after: "Size 12",
  },
  {
    name: "Chidinma O.", city: "Abuja",
    text: "My tummy is so flat after 3 kids — I didn't believe it was possible. The detox tea flushed out bloating in my first week and the Faja gave me instant shape.",
    stars: 5, product: "3 Product Combo", result: "Flat tummy in 3 weeks",
    before: "XL", after: "M",
  },
  {
    name: "Blessing T.", city: "Port Harcourt",
    text: "I started with the slimming tea to control my cravings and dropped from size 14 to size 10 in just 2 months. My waist trainer finished the job!",
    stars: 5, product: "3 Product Combo + Waist Trainer", result: "Size 14 → 10 in 2 months",
    before: "Size 14", after: "Size 10",
  },
  {
    name: "Ngozi A.", city: "Enugu",
    text: "Ordered the combo pack — absolutely worth every naira. My skin cleared up too, my appetite is under control and my shape has never looked this good.",
    stars: 5, product: "Full Combo (4 Different Products)", result: "Clearer skin + flat belly",
    before: "2XL", after: "L",
  },
  {
    name: "Folake B.", city: "Ibadan",
    text: "The nighttime nightwear set is so soft and flattering — my husband keeps complimenting me! Delivery was fast and the packaging was premium.",
    stars: 5, product: "Nightwear Collection", result: "Confidence restored",
  },
  {
    name: "Amina S.", city: "Kano",
    text: "I ordered the tummy control tight shorts and the slimming tea together. Within 4 weeks my waist shrunk by 3 inches. Customer care even called to check on my progress!",
    stars: 5, product: "Tummy Control Tight Shorts + Slimming Tea", result: "3 inches off my waist",
    before: "Size 18", after: "Size 14",
  },
  {
    name: "Grace E.", city: "Lagos",
    text: "I was skeptical about teas, but this one actually works. No running stomach, just lighter, less bloated and 6kg down in 5 weeks. I'm on my second order.",
    stars: 5, product: "Full Combo (4 Different Products)", result: "6kg lost in 5 weeks",
  },
  {
    name: "Halima Y.", city: "Abuja",
    text: "The seamless body shaper is invisible under my clothes and so comfortable. ChixatSlim is now my go-to store for everything shapewear!",
    stars: 5, product: "Seamless Body Shaper Open Back", result: "Invisible under any outfit",
  },
];

const BENEFITS = [
  { icon: Leaf, title: "Detox & Cleanse From Within", desc: "Our herbal slimming teas flush out toxins, reduce bloating and support healthy digestion — naturally, with no harsh laxatives." },
  { icon: TrendingDown, title: "Boost Metabolism & Burn Fat", desc: "Thermogenic botanicals fire up your metabolism so your body burns more calories all day, even while you rest." },
  { icon: Heart, title: "Control Appetite & Cravings", desc: "Feel fuller for longer, stop midnight snacking and build eating habits that actually last." },
  { icon: Zap, title: "Glow, Energy & Confidence", desc: "Lighter, brighter skin and steady all-day energy. Pair your tea with our shapewear for visible results from day one." },
];

const STEPS = [
  { num: "01", title: "Pick Your Tea Plan", desc: "Start with the 3-product or full 4-product slimming combo — matched to your body goals and delivered nationwide." },
  { num: "02", title: "Sip Daily, Feel The Difference", desc: "One cup morning and night. Detox, curb cravings and watch the bloating disappear in the first week." },
  { num: "03", title: "Pair With Shapewear (Optional)", desc: "Add a Colombian faja, waist trainer or tummy control piece to snatch your waist while the tea works from within." },
];

const TEA_IMAGE_FALLBACK =
  "https://i.ibb.co/8gjKgGTd/Gemini-Generated-Image-rgmwfhrgmwfhrgmw-1.png";
const SHAPEWEAR_IMAGE_FALLBACK =
  "https://i.ibb.co/FLmpGMSN/Whats-App-Image-2026-05-05-at-6-54-32-AM.jpg";

export default function HomePage({ products, formatPrice }: HomePageProps) {
  const teaProducts = products.filter((p) => getCategoryGroupId(p.category) === "tea");
  const shapewearProducts = products.filter((p) => getCategoryGroupId(p.category) === "shapewear");
  const nightwearProducts = products.filter((p) => getCategoryGroupId(p.category) === "nightwear");

  // Hero slideshow: teas only. Each tea with an image gets a slide.
  const heroTeaList = teaProducts.filter((p) => p.images && p.images.length > 0);
  const heroSlides =
    heroTeaList.length > 0
      ? heroTeaList.map((p) => ({
          image: p.images[0],
          name: p.name,
          price: p.price as number | undefined,
          path: productPath(p),
        }))
      : [
          {
            image: TEA_IMAGE_FALLBACK,
            name: "ChixatSlim Slimming Tea",
            price: undefined as number | undefined,
            path: categoryPath("tea"),
          },
        ];
  const [slide, setSlide] = useState(0);
  const [slidesPaused, setSlidesPaused] = useState(false);
  const slideCount = heroSlides.length;
  const activeSlide = heroSlides[slide % slideCount];
  const heroImage = activeSlide.image;
  const slideImagesKey = heroSlides.map((s) => s.image).join("|");

  // Preload every tea image so slide changes never flash empty.
  useEffect(() => {
    heroSlides.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideImagesKey]);

  useEffect(() => {
    if (slideCount <= 1 || slidesPaused) return;
    const id = window.setTimeout(
      () => setSlide((s) => (s + 1) % slideCount),
      4500
    );
    return () => window.clearTimeout(id);
  }, [slide, slideCount, slidesPaused]);

  const goToSlide = (i: number) =>
    setSlide(((i % slideCount) + slideCount) % slideCount);

  const groupProducts: Record<string, Product[]> = {
    tea: teaProducts,
    shapewear: shapewearProducts,
    nightwear: nightwearProducts,
  };

  const featuredTeas = teaProducts.length > 0 ? teaProducts.slice(0, 4) : [];
  const otherFeatured = [...shapewearProducts, ...nightwearProducts].slice(0, 4);

  const averageRating =
    TESTIMONIALS.reduce((sum, t) => sum + t.stars, 0) / TESTIMONIALS.length;

  return (
    <div className="overflow-x-hidden">
      {/* ── HERO (tea-focused) ── */}
      <section className="hero-gradient-tea min-h-[calc(100svh-128px)] md:min-h-[calc(100svh-104px)] lg:min-h-[calc(100svh-96px)] flex flex-col justify-center relative overflow-hidden">
        {/* Mobile: product image as right-side background */}
        <div className="absolute inset-0 lg:hidden pointer-events-none overflow-hidden">
          <div className="absolute inset-0 z-[2]"
            style={{ background: "linear-gradient(to right, #122509 0%, #122509 32%, rgba(18,37,9,0.45) 62%, rgba(18,37,9,0) 88%)" }}
          />
          <div className="absolute inset-0 z-[1] flex items-center justify-end overflow-hidden">
            <AnimatePresence>
              <motion.img
                key={heroImage}
                src={heroImage}
                alt=""
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.25 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute h-3/4 w-auto object-contain"
                style={{ right: "-25%" }}
              />
            </AnimatePresence>
          </div>
        </div>

        {/* Decorative tea-leaf pattern, ambient glow & grain */}
        <div className="absolute inset-0 z-[3] pointer-events-none overflow-hidden" aria-hidden="true">
          <svg className="hero-pattern" preserveAspectRatio="none">
            <defs>
              <pattern id="hero-leaf-lattice" width="96" height="96" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)">
                <g fill="none" strokeLinecap="round">
                  <path d="M48 0 L96 48 L48 96 L0 48 Z" stroke="#a3e635" strokeWidth="0.8" />
                  <path d="M48 24 L72 48 L48 72 L24 48 Z" stroke="#facc15" strokeWidth="0.6" />
                  <circle cx="0" cy="0" r="1.5" fill="#fde68a" />
                  <circle cx="96" cy="96" r="1.5" fill="#fde68a" />
                  <circle cx="0" cy="96" r="1.1" fill="#a3e635" />
                  <circle cx="96" cy="0" r="1.1" fill="#a3e635" />
                </g>
                <g>
                  <path d="M48 34 C53 38.5 53 43.5 48 48 C43 43.5 43 38.5 48 34 Z" fill="#a3e635" />
                  <path d="M48 62 C53 57.5 53 52.5 48 48 C43 52.5 43 57.5 48 62 Z" fill="#a3e635" />
                  <path d="M34 48 C38.5 43 43.5 43 48 48 C43.5 53 38.5 53 34 48 Z" fill="#fde68a" />
                  <path d="M62 48 C57.5 43 52.5 43 48 48 C52.5 53 57.5 53 62 48 Z" fill="#fde68a" />
                  <circle cx="48" cy="48" r="1.9" fill="#ecfccb" />
                </g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hero-leaf-lattice)" />
          </svg>
          <div className="hero-pattern-fade absolute inset-0" />
          <div className="hero-grain absolute inset-0" />
        </div>

        <div className="max-w-7xl mx-auto px-4 py-5 md:py-10 lg:py-8 grid lg:grid-cols-2 gap-0 lg:gap-12 items-stretch lg:items-center relative z-10 w-full flex-1">
          {/* Left copy */}
          <div className="flex flex-col items-start justify-between gap-4 sm:gap-5 lg:justify-center lg:gap-0">
            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
              <span className="inline-flex items-center gap-1.5 bg-lime-400/15 border border-lime-400/30 text-lime-300 text-xs sm:text-[13px] font-semibold px-3.5 py-2 rounded-full lg:mb-4 uppercase tracking-[0.14em]">
                <Leaf size={13} /> Nigeria's #1 Slimming Tea & Shapewear Store
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="font-display text-[2.75rem] leading-[1.06] tracking-[-0.02em] sm:text-[3.25rem] md:text-[3.5rem] lg:text-[3.75rem] xl:text-[4rem] font-extrabold text-white lg:mb-4"
            >
              Sip Your Way{" "}
              <span className="gradient-text-tea">Slim</span>
              <br />& <span className="gradient-text-tea">Glow</span>
              <br />From Within.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="text-gray-200/90 text-base sm:text-lg md:text-xl leading-relaxed lg:leading-[1.7] lg:mb-6 max-w-xl"
            >
              Our best-selling herbal slimming teas detox, burn fat and curb cravings naturally — now paired with premium Colombian shapewear and a brand-new nightwear collection to complete the transformation.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap gap-2.5 sm:gap-3 md:gap-4 lg:mb-6 w-full sm:w-auto"
            >
              <Link
                to={categoryPath("tea")}
                className="bg-lime-500 hover:bg-lime-400 text-gray-950 font-bold px-6 py-3.5 md:px-8 rounded-full text-[15px] sm:text-base flex items-center gap-2 transition shadow-lg shadow-lime-500/30 hover:scale-[1.03] active:scale-[0.97]"
              >
                Shop Slimming Teas <ArrowRight size={18} />
              </Link>
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={() => document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" })}
                className="glass border border-white/20 text-white font-semibold px-6 py-3.5 md:px-8 rounded-full text-[15px] sm:text-base flex items-center gap-2 hover:bg-white/10 transition"
              >
                Browse Categories <ChevronRight size={18} />
              </motion.button>
            </motion.div>

            {/* Mini stats */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex gap-5 sm:gap-7 md:gap-8"
            >
              {[
                { val: "10,000+", label: "Happy Customers" },
                { val: "4.9★", label: "Average Rating" },
                { val: "2–6 Weeks", label: "Results Seen" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-extrabold text-lime-300">{s.val}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{s.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — slimming tea slideshow (teas only) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.3 }}
            className="relative hidden lg:flex flex-col items-center justify-center"
            onMouseEnter={() => setSlidesPaused(true)}
            onMouseLeave={() => setSlidesPaused(false)}
          >
            <div className="relative">
              {/* Glow ring */}
              <div className="absolute -inset-4 rounded-[2.5rem] blur-3xl opacity-25"
                style={{ background: "linear-gradient(135deg,#4ade80,#facc15)" }} />

              {/* Slide frame */}
              <div className="relative z-10 w-[clamp(250px,24vw,340px)] aspect-[3/4] mx-auto">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={heroImage}
                    initial={{ opacity: 0, x: 46, scale: 1.03 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -46, scale: 0.97 }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <Link
                      to={activeSlide.path}
                      aria-label={`View ${activeSlide.name}`}
                      className="block w-full h-full group"
                    >
                      <img
                        src={heroImage}
                        alt={`${activeSlide.name} — ChixatSlim slimming tea`}
                        className="w-full h-full rounded-[1.75rem] shadow-2xl object-cover ring-1 ring-white/10 transition duration-500 group-hover:scale-[1.01]"
                      />
                      <div className="absolute inset-x-0 bottom-0 rounded-b-[1.75rem] bg-gradient-to-t from-[#0b1705] via-[#122509]/85 to-transparent px-5 pb-5 pt-16 pointer-events-none">
                        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-lime-300 mb-1">
                          Slimming Tea
                        </p>
                        <div className="flex items-end justify-between gap-3">
                          <p className="text-[15px] font-extrabold text-white leading-tight">
                            {activeSlide.name}
                          </p>
                          {activeSlide.price != null && (
                            <p className="text-lime-300 font-extrabold text-base whitespace-nowrap">
                              {formatPrice(activeSlide.price)}
                            </p>
                          )}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Floating badge 1 */}
              <motion.div
                initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 }}
                className="absolute -right-6 top-8 z-20 glass-white rounded-2xl px-4 py-3 shadow-xl pointer-events-none"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <Leaf size={15} className="text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-800">Detox & Burn</p>
                    <p className="text-[10px] text-gray-500">100% herbal blend</p>
                  </div>
                </div>
              </motion.div>

              {/* Floating badge 2 */}
              <motion.div
                initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.0 }}
                className="absolute -left-6 bottom-36 z-20 glass-white rounded-2xl px-4 py-3 shadow-xl pointer-events-none"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <Star size={15} className="text-orange-500 fill-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-800">Best Seller</p>
                    <p className="text-[10px] text-gray-500">Slimming Tea Combos</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Slideshow controls: arrows + dots */}
            {slideCount > 1 && (
              <div className="flex items-center gap-3 mt-6">
                <button
                  type="button"
                  aria-label="Previous slimming tea"
                  onClick={() => goToSlide(slide - 1)}
                  className="w-8 h-8 rounded-full border border-white/20 bg-white/5 text-white flex items-center justify-center hover:bg-white/15 transition"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="flex items-center gap-1.5">
                  {heroSlides.map((s, i) => {
                    const active = i === slide % slideCount;
                    return (
                      <button
                        key={s.image}
                        type="button"
                        aria-label={`Show ${s.name}`}
                        aria-current={active ? "true" : undefined}
                        onClick={() => goToSlide(i)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          active
                            ? "w-6 bg-lime-400"
                            : "w-1.5 bg-white/30 hover:bg-white/60"
                        }`}
                      />
                    );
                  })}
                </div>
                <button
                  type="button"
                  aria-label="Next slimming tea"
                  onClick={() => goToSlide(slide + 1)}
                  className="w-8 h-8 rounded-full border border-white/20 bg-white/5 text-white flex items-center justify-center hover:bg-white/15 transition"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 10, 0] }} transition={{ duration: 1.5, repeat: Infinity }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-1.5"
        >
          <p className="text-gray-500 text-xs uppercase tracking-widest">Scroll</p>
          <div className="w-px h-10 bg-gradient-to-b from-lime-400 to-transparent" />
        </motion.div>
      </section>

      {/* ── SHOP BY CATEGORY (clear, unmistakable categories) ── */}
      <section id="categories" className="py-20 bg-pattern-light">
        <div className="max-w-7xl mx-auto px-4">
          <FadeUp>
            <div className="text-center mb-12">
              <span className="text-green-600 font-bold text-sm uppercase tracking-widest">Shop By Category</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-gray-900 mt-2">
                Choose Your <span className="gradient-text">Category</span>
              </h2>
              <p className="text-gray-500 mt-4 max-w-xl mx-auto">
                Three clear collections. Start with our signature slimming teas — the heart of ChixatSlim.
              </p>
            </div>
          </FadeUp>

          <div className="grid md:grid-cols-3 gap-6">
            {CATEGORY_GROUPS.map((group, i) => {
              const list = groupProducts[group.id] || [];
              const image = list[0]?.images?.[0] || (group.id === "tea" ? TEA_IMAGE_FALLBACK : group.id === "shapewear" ? SHAPEWEAR_IMAGE_FALLBACK : undefined);
              const isTea = group.id === "tea";
              return (
                <FadeUp key={group.id} delay={i * 0.1}>
                  <Link
                    to={categoryPath(group.id)}
                    className={`block w-full text-left rounded-3xl overflow-hidden relative group shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 ${
                      isTea ? "md:-mt-3 ring-4 ring-lime-300/60" : ""
                    }`}
                    style={{ minHeight: 380 }}
                  >
                    {/* Background */}
                    {image ? (
                      <img
                        src={image}
                        alt={group.name}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0" style={{ background: group.gradient }} />
                    )}
                    <div className="absolute inset-0" style={{ background: group.gradient, opacity: image ? 0.78 : 1 }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                    <div className="relative z-10 h-full min-h-[380px] flex flex-col justify-end p-6 text-white">
                      <div className="flex items-center gap-2 mb-2">
                        {group.id === "tea" ? <Leaf size={20} className="text-lime-300" /> : group.id === "nightwear" ? <Moon size={20} className="text-pink-200" /> : <Sparkles size={20} className="text-orange-200" />}
                        <span className="text-xs font-bold uppercase tracking-widest opacity-90">{group.tagline}</span>
                      </div>
                      <h3 className="font-display text-4xl md:text-3xl leading-tight font-black mb-2">{group.name}</h3>
                      <p className="text-base md:text-sm text-white/90 leading-relaxed mb-4">{group.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold bg-white/20 backdrop-blur px-3 py-1.5 rounded-full">
                          {list.length > 0 ? `${list.length} product${list.length > 1 ? "s" : ""}` : "Shop now"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-sm group-hover:gap-2 transition-all">
                          Explore <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <section className="bg-gradient-to-r from-green-600 to-lime-600 py-6">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-white">
            {[
              { icon: Users, val: "10,000+", label: "Transformed Bodies" },
              { icon: Leaf, val: "100%", label: "Herbal Tea Blends" },
              { icon: Package, val: "Fast", label: "Nationwide Delivery" },
              { icon: Star, val: "4.9/5", label: "Customer Rating" },
            ].map(({ icon: Icon, val, label }) => (
              <motion.div key={label} whileHover={{ scale: 1.05 }} className="flex flex-col items-center gap-1">
                <Icon size={20} className="opacity-80" />
                <p className="text-2xl font-black">{val}</p>
                <p className="text-lime-100 text-xs">{label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-24 bg-pattern-light">
        <div className="max-w-6xl mx-auto px-4">
          <FadeUp>
            <div className="text-center mb-16">
              <span className="text-green-600 font-bold text-sm uppercase tracking-widest">Your Journey</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-gray-900 mt-2">
                How ChixatSlim <span className="gradient-text-tea">Works</span>
              </h2>
              <p className="text-gray-500 mt-4 max-w-xl mx-auto">Three simple steps to the body you've always wanted — starting with a cup of tea.</p>
            </div>
          </FadeUp>

          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-px bg-gradient-to-r from-green-200 via-green-500 to-green-200" />
            {STEPS.map((step, i) => (
              <FadeUp key={step.num} delay={i * 0.15}>
                <motion.div whileHover={{ y: -6 }} className="text-center relative">
                  <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center text-white font-black text-2xl relative"
                    style={{ background: "linear-gradient(135deg,#16a34a,#facc15)" }}>
                    {step.num}
                    <div className="absolute inset-0 rounded-full animate-pulse-ring opacity-30"
                      style={{ background: "linear-gradient(135deg,#16a34a,#facc15)" }} />
                  </div>
                  <h3 className="font-bold text-xl text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </motion.div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── TEA SPOTLIGHT / FEATURED TEAS ── */}
      <section className="py-24 bg-gradient-to-b from-lime-50 to-white">
        <div className="max-w-7xl mx-auto px-4">
          <FadeUp>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <span className="text-green-600 font-bold text-sm uppercase tracking-widest">The ChixatSlim Signature</span>
                <h2 className="font-display text-4xl md:text-5xl font-black text-gray-900 mt-2">
                  Slimming <span className="gradient-text-tea">Teas & Combos</span>
                </h2>
                <p className="text-gray-500 mt-3 max-w-lg">
                  Our most-loved products. Herbal blends that detox, boost metabolism and suppress appetite — so you lose weight naturally, from within.
                </p>
              </div>
              <Link
                to={categoryPath("tea")}
                className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold px-6 py-3 rounded-full text-sm transition self-start md:self-auto hover:scale-[1.03]"
              >
                Shop All Teas <ArrowRight size={16} />
              </Link>
            </div>
          </FadeUp>

          {featuredTeas.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {featuredTeas.map((product, i) => (
                <FadeUp key={product.id} delay={i * 0.08}>
                  <Link
                    to={productPath(product)}
                    className="block bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 group border border-lime-100"
                  >
                    <div className="relative aspect-square overflow-hidden bg-gray-100">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        loading="lazy"
                      />
                      {product.badge && (
                        <span className="absolute top-3 left-3 bg-green-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                          {product.badge}
                        </span>
                      )}
                      <span className="absolute top-3 right-3 bg-lime-400 text-gray-950 text-[10px] font-black px-2 py-1 rounded-full flex items-center gap-1">
                        <Leaf size={10} /> TEA
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-5">
                        <span className="bg-white text-green-700 font-bold text-sm px-5 py-2 rounded-full">
                          View Product
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{product.name}</h3>
                      <p className="text-xs text-gray-400 mb-3 line-clamp-2">{product.description.slice(0, 70)}...</p>
                      <div className="flex items-center justify-between">
                        <span className="text-green-700 font-black text-lg">{formatPrice(product.price)}</span>
                        <span className="w-9 h-9 bg-lime-500 group-hover:bg-lime-600 text-gray-950 rounded-full flex items-center justify-center transition">
                          <ArrowRight size={15} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </FadeUp>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-lime-100 p-10 text-center">
              <p className="text-gray-600 font-semibold">New tea blends landing soon — call <span className="text-green-700">+234 911 454 6210</span> to order.</p>
            </div>
          )}
        </div>
      </section>

      {/* ── SHAPEWEAR & NIGHTWEAR FAVOURITES ── */}
      {(shapewearProducts.length > 0 || nightwearProducts.length > 0) && (
        <section className="py-24 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4">
            <FadeUp>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
                <div>
                  <span className="text-orange-500 font-bold text-sm uppercase tracking-widest">More Ways To Transform</span>
                  <h2 className="font-display text-4xl md:text-5xl font-black text-gray-900 mt-2">
                    Shapewear & <span className="gradient-text">Nightwear</span>
                  </h2>
                  <p className="text-gray-500 mt-3 max-w-lg">
                    Sculpt your silhouette instantly with Colombian shapewear or wind down in our new nightwear collection.
                  </p>
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-full text-sm transition self-start md:self-auto hover:scale-[1.03]"
                >
                  View All <ArrowRight size={16} />
                </Link>
              </div>
            </FadeUp>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {otherFeatured.map((product, i) => {
                const group = getCategoryGroupId(product.category);
                return (
                  <FadeUp key={product.id} delay={i * 0.08}>
                    <Link
                      to={productPath(product)}
                      className="block bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 group"
                    >
                      <div className="relative aspect-square overflow-hidden bg-gray-100">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          loading="lazy"
                        />
                        <span className={`absolute top-3 left-3 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          group === "nightwear" ? "bg-purple-600" : "bg-orange-500"
                        }`}>
                          {group === "nightwear" ? "Nightwear" : "Shapewear"}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{product.name}</h3>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-orange-600 font-black text-lg">{formatPrice(product.price)}</span>
                          <ArrowRight size={16} className="text-gray-400 group-hover:text-orange-500 transition" />
                        </div>
                      </div>
                    </Link>
                  </FadeUp>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── VIDEO SHOWCASE ── */}
      <section className="py-24 bg-black relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ background: "radial-gradient(ellipse at 50% 50%, #4ade80 0%, transparent 70%)" }} />
        <div className="max-w-5xl mx-auto px-4 relative z-10">
          <FadeUp>
            <div className="text-center mb-12">
              <span className="text-lime-400 font-bold text-sm uppercase tracking-widest">See It In Action</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-white mt-2">
                Watch the <span className="gradient-text-tea">Transformation</span>
              </h2>
              <p className="text-gray-400 mt-4 max-w-xl mx-auto text-sm">
                Our premium combo teas work from within — detox, boost metabolism, and sculpt the silhouette you deserve.
              </p>
            </div>
          </FadeUp>
          <FadeUp delay={0.15}>
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/10 aspect-video">
              <iframe
                src="https://player.vimeo.com/video/1213236455?title=0&byline=0&portrait=0"
                className="absolute inset-0 w-full h-full"
                allow="autoplay; fullscreen"
                allowFullScreen
                title="ChixatSlim Transformation Video"
              />
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── BENEFITS (tea-first) ── */}
      <section className="py-24" style={{ background: "linear-gradient(135deg,#07130a,#0f1f0a)" }}>
        <div className="max-w-6xl mx-auto px-4">
          <FadeUp>
            <div className="text-center mb-16">
              <span className="text-lime-400 font-bold text-sm uppercase tracking-widest">Why Our Teas Work</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-white mt-2">
                Nature-Backed <span className="gradient-text-tea">Results</span>
              </h2>
            </div>
          </FadeUp>
          <div className="grid md:grid-cols-2 gap-6">
            {BENEFITS.map((b, i) => (
              <FadeUp key={b.title} delay={i * 0.12}>
                <motion.div
                  whileHover={{ scale: 1.02, borderColor: "rgba(163,230,53,0.5)" }}
                  className="glass rounded-2xl p-6 flex gap-5 cursor-default border border-white/10 transition-all duration-300"
                >
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,#16a34a,#a3e635)" }}>
                    <b.icon size={22} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg mb-2">{b.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{b.desc}</p>
                  </div>
                </motion.div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── CUSTOMER TESTIMONIALS ── */}
      <section id="testimonials" className="py-24 bg-pattern-light overflow-hidden">
        <div className="max-w-7xl mx-auto px-4">
          <FadeUp>
            <div className="text-center mb-12">
              <span className="text-green-600 font-bold text-sm uppercase tracking-widest">Customer Reviews</span>
              <h2 className="font-display text-4xl md:text-5xl font-black text-gray-900 mt-2">
                What Our Customers <span className="gradient-text-tea">Are Saying</span>
              </h2>
              <div className="flex items-center justify-center gap-3 mt-6">
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={20} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-gray-700 font-semibold text-sm">
                  {averageRating.toFixed(1)} out of 5
                </p>
                <span className="text-gray-400 text-sm">·</span>
                <p className="text-gray-500 text-sm">Based on 2,400+ verified reviews</p>
              </div>
              <p className="text-gray-500 mt-3 max-w-xl mx-auto">
                Real customers, real bodies, real results — no filters, no lies.
              </p>
            </div>
          </FadeUp>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <FadeUp key={t.name} delay={(i % 3) * 0.1}>
                <motion.div
                  whileHover={{ y: -6 }}
                  className="rounded-2xl p-6 border border-gray-100 shadow-md hover:shadow-xl transition-all duration-300 h-full flex flex-col relative"
                  style={{ background: i % 2 === 0 ? "#fff" : "linear-gradient(135deg,#f7fee7,#fff)" }}
                >
                  <Quote size={34} className="absolute top-4 right-4 text-gray-100" />
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-1">
                      {[...Array(t.stars)].map((_, j) => (
                        <Star key={j} size={15} className="text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-50 px-2 py-1 rounded-full">
                      <BadgeCheck size={12} /> Verified Buyer
                    </span>
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed mb-4 italic flex-1">"{t.text}"</p>

                  {t.result && (
                    <div className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-green-700 bg-lime-50 border border-lime-200 px-3 py-1.5 rounded-full self-start">
                      <TrendingDown size={13} /> {t.result}
                    </div>
                  )}

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                        style={{ background: "linear-gradient(135deg,#16a34a,#facc15)" }}>
                        {t.name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 text-sm truncate">{t.name}</p>
                        <p className="text-gray-400 text-xs">{t.city}</p>
                      </div>
                    </div>
                    {t.before && t.after && (
                      <div className="flex items-center gap-1.5 text-[10px] flex-shrink-0">
                        <span className="bg-red-50 text-red-500 font-bold px-2 py-1 rounded-full">{t.before}</span>
                        <ArrowRight size={11} className="text-gray-400" />
                        <span className="bg-green-50 text-green-600 font-bold px-2 py-1 rounded-full">{t.after}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-3 flex items-center gap-1">
                    <Leaf size={11} className="text-green-500" /> Purchased: {t.product}
                  </p>
                </motion.div>
              </FadeUp>
            ))}
          </div>

          <FadeUp delay={0.2}>
            <div className="text-center mt-12">
              <p className="text-gray-500 text-sm mb-4">Join thousands of Nigerian women who transformed with ChixatSlim.</p>
              <Link
                to={categoryPath("tea")}
                className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-3.5 rounded-full text-sm transition hover:scale-[1.03]"
              >
                Start Your Tea Journey <ArrowRight size={16} />
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section className="py-14 bg-gray-50 border-y border-gray-100">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Shield, title: "100% Authentic", desc: "Natural herbal blends & certified shapewear" },
              { icon: Zap, title: "Fast Delivery", desc: "Nationwide shipping in days" },
              { icon: CheckCircle, title: "7-Day Returns", desc: "Not happy? We'll fix it" },
              { icon: Heart, title: "10K+ Satisfied", desc: "Join our community of winners" },
            ].map(({ icon: Icon, title, desc }, i) => (
              <FadeUp key={title} delay={i * 0.1}>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,#f0fdf4,#dcfce7)" }}>
                    <Icon size={22} className="text-green-600" />
                  </div>
                  <p className="font-bold text-gray-800 text-sm">{title}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{desc}</p>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-28 hero-gradient-tea relative overflow-hidden">
        <div className="absolute inset-0 opacity-20"
          style={{ background: "radial-gradient(ellipse at center, #4ade80 0%, transparent 70%)" }} />
        <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
          <FadeUp>
            <span className="text-lime-400 font-bold text-sm uppercase tracking-widest block mb-4">Start Today</span>
            <h2 className="font-display text-4xl md:text-6xl font-black text-white mb-6 leading-tight">
              Your <span className="gradient-text-tea">Dream Body</span><br />Is One Cup Away
            </h2>
            <p className="text-gray-400 text-lg mb-10 max-w-xl mx-auto">
              Over 10,000 Nigerian women have already transformed their bodies with our slimming teas and shapewear. Don't wait — your journey starts now.
            </p>
            <Link
              to={categoryPath("tea")}
              className="bg-lime-500 hover:bg-lime-400 text-gray-950 font-black px-10 py-5 rounded-full text-lg inline-flex items-center gap-3 transition shadow-xl shadow-lime-500/30 hover:scale-[1.04]"
            >
              Shop Slimming Teas <Flame size={20} />
            </Link>
            <p className="text-gray-500 text-sm mt-6">📞 Call to Order: +234 911 454 6210</p>
          </FadeUp>
        </div>
      </section>
    </div>
  );
}
