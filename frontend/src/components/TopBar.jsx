import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  MessageCircle,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
  CupSoda,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { BUSINESS_WHATSAPP } from "../constants";

const waLink = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(
  "Habari Mkeka Kitchen! I'd like to make an order."
)}`;

export default function TopBar({ quiet = false }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { count, setDrawerOpen } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const submitSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/menu?search=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery("");
    }
  };

  const items = [
    { label: "Home", icon: Home, to: "/" },
    { label: "Your Order", icon: ShoppingBag, to: null, cart: true },
    { label: "Full Menu", icon: UtensilsCrossed, to: "/menu" },
    { label: "Drinks", icon: CupSoda, to: "/menu?category=drink" },
    { label: "Chat on WhatsApp", icon: MessageCircle, href: waLink },
    { label: "Login / Register", icon: LogIn, to: "/login" },
    ...(isAdmin ? [{ label: "Admin Panel", icon: LayoutDashboard, to: "/admin" }] : []),
  ];

  return (
    <>
      <header
        className={`z-40 ${
          quiet
            ? "fixed inset-x-0 top-0 lg:absolute"
            : "fixed inset-x-0 top-0"
        }`}
      >
        <div
          className={`flex items-center justify-end gap-1 ${
            quiet ? "px-5 py-4 lg:px-8 lg:py-5" : "mx-auto max-w-7xl px-4 py-4 lg:px-8"
          }`}
        >
          {quiet && (
            <Link to="/" aria-label="Mkeka Kitchen home" className="mr-auto flex items-baseline gap-2 pl-1">
              <span className="font-serif text-[26px] font-medium leading-none tracking-tight text-ink">
                Mkeka
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-stone">
                Kitchen
              </span>
            </Link>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1">
            <AnimatePresence>
              {searchOpen && (
                <motion.form
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 200 }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={submitSearch}
                  className="overflow-hidden"
                >
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search dishes..."
                    className="field !rounded-pill !py-2"
                  />
                </motion.form>
              )}
            </AnimatePresence>

            <button
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              className="flex h-10 w-10 items-center justify-center text-stone transition hover:text-ink"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open cart"
              className={`relative flex h-10 w-10 items-center justify-center text-stone transition hover:text-ink ${
                quiet ? "lg:hidden" : ""
              }`}
            >
              <ShoppingBag className="h-5 w-5" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-ink"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Menu"
              className="flex h-10 w-10 items-center justify-center text-stone transition hover:text-ink"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="card fixed right-3 top-3 z-50 flex w-72 flex-col gap-1 p-4 !rounded-card"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold tracking-tight">
                  {user ? `Karibu, ${user.name?.split(" ")[0] || "Guest"}` : "Menu"}
                </span>
                <button
                  onClick={() => setMenuOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-field bg-black/5 transition hover:bg-black/10"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {items.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setMenuOpen(false);
                    if (item.cart) setDrawerOpen(true);
                    else if (item.href) window.open(item.href, "_blank");
                    else navigate(item.to);
                  }}
                  className="flex items-center gap-3 rounded-field px-3 py-2.5 text-left text-sm font-medium text-stone transition hover:bg-black/5 hover:text-ink"
                >
                  <item.icon className="h-5 w-5 text-mist" />
                  <span className="flex-1">{item.label}</span>
                  {item.cart && count > 0 && (
                    <span className="rounded-pill bg-gold px-2 py-0.5 text-[11px] font-bold text-ink">
                      {count}
                    </span>
                  )}
                </button>
              ))}
              {user && (
                <button
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-field px-3 py-2.5 text-left text-sm font-medium text-stone transition hover:bg-black/5"
                >
                  <LogOut className="h-5 w-5 text-danger" />
                  Log out
                </button>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
