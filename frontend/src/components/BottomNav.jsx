import { useLocation, useNavigate } from "react-router-dom";
import { CalendarHeart, CupSoda, MessageCircle, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { BUSINESS_WHATSAPP } from "../constants";
import { useCart } from "../context/CartContext";

const waChat = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(
  "Habari Mkeka Kitchen! I'd like to chat about an event."
)}`;

function NavButton({ label, icon: Icon, active, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${
        active ? "text-ink" : "text-stone hover:text-ink"
      }`}
    >
      <Icon className="h-5 w-5" strokeWidth={1.75} />
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">
          {badge}
        </span>
      )}
    </button>
  );
}

/**
 * Quiet icon row on a solid ivory bar (no blur) so it stays legible over the floor.
 * "Plan my event" is the single emphasised control — the page's main conversion.
 */
export default function BottomNav({ className = "" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { count, setDrawerOpen } = useCart();

  return (
    <nav aria-label="Quick actions" className={`z-40 flex items-center justify-center px-4 ${className}`}>
      <div className="flex items-center gap-2 rounded-full bg-ivory px-3 py-1.5 shadow-card lg:gap-3">
        <NavButton
          label="Menu"
          icon={UtensilsCrossed}
          active={location.pathname === "/menu"}
          onClick={() => navigate("/menu")}
        />
        <NavButton label="Drinks" icon={CupSoda} onClick={() => navigate("/menu?category=drink")} />
        <NavButton label="Your order" icon={ShoppingBag} badge={count} onClick={() => setDrawerOpen(true)} />
        <NavButton label="Chat on WhatsApp" icon={MessageCircle} onClick={() => window.open(waChat, "_blank", "noopener")} />
        <button
          onClick={() => navigate("/plan")}
          aria-label="Plan my event"
          title="Plan my event"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink shadow-card transition hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
        >
          <CalendarHeart className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  );
}
