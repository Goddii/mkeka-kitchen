import { useLocation, useNavigate } from "react-router-dom";
import {
  CupSoda,
  MessageCircle,
  ShoppingBag,
  UtensilsCrossed,
  User,
} from "lucide-react";
import { BUSINESS_WHATSAPP } from "../constants";
import { useCart } from "../context/CartContext";

const waChat = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(
  "Habari Mkeka Kitchen! I'd like to chat about an order."
)}`;

function NavButton({ label, icon: Icon, active, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 ${
        active ? "bg-ink/10 text-ink" : "text-stone hover:bg-ink/5 hover:text-ink"
      }`}
    >
      <Icon className="h-5 w-5" />
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink">
          {badge}
        </span>
      )}
    </button>
  );
}

export default function BottomNav({ className = "" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { count, setDrawerOpen } = useCart();

  return (
    <nav className={`z-40 flex items-center justify-center px-4 ${className}`}>
      <div className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-2 shadow-float backdrop-blur-md">
        <NavButton
          label="Menu"
          icon={UtensilsCrossed}
          active={location.pathname === "/menu"}
          onClick={() => navigate("/menu")}
        />
        <NavButton
          label="Drinks"
          icon={CupSoda}
          onClick={() => navigate("/menu?category=drink")}
        />
        <NavButton
          label="Your Order"
          icon={ShoppingBag}
          badge={count}
          onClick={() => setDrawerOpen(true)}
        />
        <NavButton
          label="Chat"
          icon={MessageCircle}
          onClick={() => window.open(waChat, "_blank")}
        />
        <NavButton
          label="Profile"
          icon={User}
          onClick={() => navigate("/login")}
        />
      </div>
    </nav>
  );
}
