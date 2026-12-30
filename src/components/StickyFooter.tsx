import { Link, useLocation } from "react-router-dom";
import { Bot, Home, LayoutGrid, ShoppingBag } from "lucide-react";

interface StickyFooterProps {
  chatOpen: boolean;
  onChatToggle: () => void;
}

/**
 * Fixed bottom navigation bar with four columns: Home, Shop, Categories, Chat.
 * The Chat column toggles SlimFit Assist — the site's shopping assistant bot.
 */
export default function StickyFooter({ chatOpen, onChatToggle }: StickyFooterProps) {
  const { pathname, hash } = useLocation();

  // Keep the admin dashboard clean
  if (pathname.startsWith("/admin")) return null;

  const isHome = pathname === "/" && hash !== "#categories";
  const isShop =
    pathname.startsWith("/shop") || pathname.startsWith("/products");
  const isCategories = pathname === "/" && hash === "#categories";

  const itemBase =
    "group relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-inset";
  const iconBase =
    "flex h-10 w-14 items-center justify-center rounded-full transition-colors group-hover:bg-lime-100 group-hover:text-green-700";

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed bottom-0 left-0 right-0 z-[60] border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(0,0,0,0.10)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4">
        <Link
          to="/"
          aria-current={isHome ? "page" : undefined}
          className={`${itemBase} ${
            isHome ? "text-green-700" : "text-gray-500 hover:text-green-700"
          }`}
        >
          <span
            className={`${iconBase} text-[#F97316] ${
              isHome ? "bg-orange-100" : ""
            }`}
          >
            <Home size={26} />
          </span>
          Home
        </Link>

        <Link
          to="/shop"
          aria-current={isShop ? "page" : undefined}
          className={`${itemBase} ${
            isShop ? "text-green-700" : "text-gray-500 hover:text-green-700"
          }`}
        >
          <span
            className={`${iconBase} text-[#F97316] ${
              isShop ? "bg-orange-100" : ""
            }`}
          >
            <ShoppingBag size={26} />
          </span>
          Shop
        </Link>

        <Link
          to="/#categories"
          aria-current={isCategories ? "page" : undefined}
          className={`${itemBase} ${
            isCategories ? "text-green-700" : "text-gray-500 hover:text-green-700"
          }`}
        >
          <span
            className={`${iconBase} text-[#F97316] ${
              isCategories ? "bg-orange-100" : ""
            }`}
          >
            <LayoutGrid size={26} />
          </span>
          Categories
        </Link>

        <button
          type="button"
          onClick={onChatToggle}
          aria-expanded={chatOpen}
          aria-controls="chat-panel"
          className={`${itemBase} ${
            chatOpen ? "text-green-700" : "text-gray-500 hover:text-green-700"
          }`}
        >
          <span
            className={`relative ${iconBase} ${
              chatOpen
                ? "bg-[#F97316] text-white"
                : "bg-orange-100 text-[#F97316]"
            }`}
          >
            <Bot size={26} />
            {!chatOpen && (
              <span className="absolute right-2 top-1 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F97316] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F97316] ring-2 ring-white" />
              </span>
            )}
          </span>
          Chat
        </button>
      </div>
    </nav>
  );
}
