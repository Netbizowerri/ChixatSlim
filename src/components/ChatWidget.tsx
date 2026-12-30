import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { Product } from "../lib/types";
import {
  getAssistantReply,
  initialAssistantMessage,
  type AssistantLink,
  type AssistantProductCard,
} from "../lib/assistant";

interface ChatWidgetProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  formatPrice: (n: number) => string;
}

interface ChatMessage {
  id: number;
  role: "user" | "bot";
  text: string;
  products?: AssistantProductCard[];
  links?: AssistantLink[];
  quickReplies?: string[];
}

function ProductCard({
  product,
  onNavigate,
}: {
  product: AssistantProductCard;
  onNavigate: () => void;
}) {
  return (
    <Link
      to={product.path}
      onClick={onNavigate}
      className="group flex w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white p-2 text-left shadow-sm transition hover:border-lime-400 hover:shadow-md"
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-14 w-12 flex-shrink-0 rounded-xl object-cover"
        />
      ) : (
        <div className="flex h-14 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-lime-100 text-green-700">
          <Sparkles size={16} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {product.badge && (
          <span className="mb-0.5 inline-block rounded-full bg-lime-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-green-800">
            {product.badge}
          </span>
        )}
        <p className="line-clamp-2 text-[12.5px] font-bold leading-snug text-gray-900">
          {product.name}
        </p>
        <p className="mt-0.5 text-[12.5px] font-extrabold text-green-700">
          {product.price}
        </p>
      </div>
      <ChevronRight
        size={16}
        className="flex-shrink-0 text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-green-700"
      />
    </Link>
  );
}

function ChatLink({
  link,
  onNavigate,
}: {
  link: AssistantLink;
  onNavigate: () => void;
}) {
  const cls =
    "inline-flex items-center gap-1.5 rounded-full bg-green-700 px-3.5 py-2 text-[12px] font-bold text-white shadow-sm transition hover:bg-green-800";
  if (link.href.startsWith("/")) {
    return (
      <Link to={link.href} onClick={onNavigate} className={cls}>
        {link.label}
        <ChevronRight size={13} />
      </Link>
    );
  }
  const isTel = link.href.startsWith("tel:");
  const isWhatsApp = link.href.startsWith("https://wa.me");
  return (
    <a
      href={link.href}
      target={isTel ? undefined : "_blank"}
      rel={isTel ? undefined : "noopener noreferrer"}
      className={cls}
    >
      {isWhatsApp ? (
        <MessageCircle size={13} />
      ) : isTel ? (
        <Phone size={13} />
      ) : (
        <ExternalLink size={13} />
      )}
      {link.label}
    </a>
  );
}

const BotAvatar = ({ small = false }: { small?: boolean }) => (
  <div
    className={`flex flex-shrink-0 items-center justify-center rounded-full bg-[#122509] text-lime-300 ${
      small ? "mr-2 mt-0.5 h-7 w-7" : "h-10 w-10"
    }`}
  >
    <Bot size={small ? 14 : 20} />
  </div>
);

export default function ChatWidget({
  open,
  onClose,
  products,
  formatPrice,
}: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const first = initialAssistantMessage();
    return [{ id: 1, role: "bot", ...first }];
  });
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const idRef = useRef(2);
  const timerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Clean up pending reply timer on unmount
  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  // Keep the conversation scrolled to the newest message. When a bot reply is
  // taller than the chat viewport (long text + product cards), align the top of
  // that reply instead so the user reads it from the beginning.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;

    if (!thinking && messages.length > 1) {
      const last = messages[messages.length - 1];
      if (last.role === "bot") {
        const node = el.querySelector<HTMLElement>(
          `[data-message-id="${last.id}"]`
        );
        if (node && node.offsetHeight > el.clientHeight - 24) {
          const nodeTop =
            node.getBoundingClientRect().top -
            el.getBoundingClientRect().top +
            el.scrollTop;
          el.scrollTop = Math.max(0, nodeTop - 12);
          return;
        }
      }
    }

    el.scrollTop = el.scrollHeight;
  }, [messages, thinking, open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Focus the input on desktop when opened
  useEffect(() => {
    if (!open) return;
    if (typeof window !== "undefined" && window.innerWidth < 640) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 260);
    return () => window.clearTimeout(t);
  }, [open]);

  const send = (raw: string) => {
    const value = raw.trim();
    if (!value || thinking) return;

    setMessages((prev) => [
      ...prev,
      { id: idRef.current++, role: "user", text: value },
    ]);
    setInput("");
    setThinking(true);

    const reply = getAssistantReply(value, products, formatPrice);
    timerRef.current = window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: idRef.current++, role: "bot", ...reply },
      ]);
      setThinking(false);
      timerRef.current = null;
    }, 650);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          key="chat-panel"
          id="chat-panel"
          role="dialog"
          aria-label="SlimFit Assist — ChixatSlim shopping assistant"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.97 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed left-3 right-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-[65] mx-auto flex h-[min(70dvh,560px)] max-w-[420px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:left-auto sm:right-5 sm:mx-0 sm:w-[380px]"
        >
          {/* Header */}
          <div
            className="relative flex items-center gap-3 px-4 py-3.5 text-white"
            style={{
              background:
                "linear-gradient(135deg,#122509 0%,#274d12 60%,#3f7a1c 100%)",
            }}
          >
            <div className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-lime-300/40 bg-lime-400/20">
              <Bot size={20} className="text-lime-300" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-lime-400 ring-2 ring-[#1a350c]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight">
                SlimFit Assist
                <span className="rounded-full bg-lime-400/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-lime-200">
                  AI
                </span>
              </p>
              <p className="truncate text-[11px] text-lime-100/80">
                Intelligent shopping assistant · Online
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          {/* Conversation */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto bg-[#f5f8ef] px-3.5 py-4"
          >
            {messages.map((m, idx) => {
              const isLast = idx === messages.length - 1;
              const isBot = m.role === "bot";
              return (
                <div
                  key={m.id}
                  data-message-id={m.id}
                  className={`flex ${isBot ? "justify-start" : "justify-end"}`}
                >
                  {isBot && <BotAvatar small />}
                  <div
                    className={`flex max-w-[82%] flex-col gap-2 ${
                      isBot ? "items-start" : "items-end"
                    }`}
                  >
                    <div
                      className={
                        isBot
                          ? "whitespace-pre-line rounded-2xl rounded-tl-md border border-gray-100 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-gray-800 shadow-sm"
                          : "whitespace-pre-line rounded-2xl rounded-tr-md bg-[#122509] px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-sm"
                      }
                    >
                      {m.text}
                    </div>

                    {isBot && m.products && m.products.length > 0 && (
                      <div className="flex w-full flex-col gap-2">
                        {m.products.map((p) => (
                          <ProductCard
                            key={`${m.id}-${p.id}`}
                            product={p}
                            onNavigate={onClose}
                          />
                        ))}
                      </div>
                    )}

                    {isBot && m.links && m.links.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {m.links.map((l) => (
                          <ChatLink
                            key={`${m.id}-${l.label}`}
                            link={l}
                            onNavigate={onClose}
                          />
                        ))}
                      </div>
                    )}

                    {isBot &&
                      isLast &&
                      !thinking &&
                      m.quickReplies &&
                      m.quickReplies.length > 0 && (
                        <div className="mt-0.5 flex flex-wrap gap-1.5">
                          {m.quickReplies.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => send(q)}
                              className="rounded-full border border-green-700/20 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-green-800 shadow-sm transition hover:border-lime-500 hover:bg-lime-50"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {thinking && (
              <div className="flex justify-start">
                <BotAvatar small />
                <div className="rounded-2xl rounded-tl-md border border-gray-100 bg-white px-4 py-3 shadow-sm">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-700 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-700 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-green-700" />
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-gray-200 bg-white px-3 pt-2.5 pb-1.5"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about teas, prices, delivery…"
              aria-label="Message SlimFit Assist"
              maxLength={300}
              className="min-w-0 flex-1 rounded-full bg-gray-100 px-4 py-2.5 text-[13px] text-gray-900 outline-none ring-green-600 transition placeholder:text-gray-400 focus:bg-white focus:ring-2"
            />
            <button
              type="submit"
              disabled={thinking || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-green-700 text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </form>
          <p className="bg-white px-4 pb-2 text-center text-[9.5px] leading-tight text-gray-400">
            Answers are generated automatically · For urgent help, chat with us on WhatsApp.
          </p>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
