import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatKES } from "../utils/format";

export default function CartDrawer() {
  const {
    items,
    count,
    subtotal,
    total,
    deliveryFee,
    drawerOpen,
    setDrawerOpen,
    updateQty,
    removeItem,
    setCheckoutOpen,
  } = useCart();

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col rounded-l-card bg-ivory shadow-float"
            role="dialog"
            aria-label="Your order"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/5 p-5">
              <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                <ShoppingBag className="h-5 w-5 text-gold" />
                Your Order
                {count > 0 && (
                  <span className="rounded-pill bg-gold px-2 py-0.5 text-xs font-bold text-ink">
                    {count}
                  </span>
                )}
              </h2>
              <button
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-field bg-black/5 transition hover:bg-black/10"
                aria-label="Close cart"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream">
                    <ShoppingBag className="h-7 w-7 text-mist" />
                  </div>
                  <p className="mt-4 text-lg font-bold">Cart tupu — empty!</p>
                  <p className="mt-1 max-w-[220px] text-sm text-mist">
                    Add some nyama choma or pilau from the menu.
                  </p>
                  <Link
                    to="/menu"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 rounded-pill bg-ink px-6 py-2.5 text-sm font-bold text-ivory transition hover:bg-ink/85"
                  >
                    Browse the menu
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.dish_id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        className="flex items-center gap-3 rounded-card bg-cream p-3"
                      >
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-14 w-14 rounded-field object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{item.name}</p>
                          <p className="text-xs text-mist">{formatKES(item.price)} each</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <button
                              onClick={() => updateQty(item.dish_id, -1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-stone transition hover:bg-black/5"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                            <button
                              onClick={() => updateQty(item.dish_id, 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-ivory transition hover:bg-ink/85"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <p className="text-sm font-bold">{formatKES(item.price * item.qty)}</p>
                          <button
                            onClick={() => removeItem(item.dish_id)}
                            className="text-mist transition hover:text-danger"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Totals + CTA */}
            {items.length > 0 && (
              <div className="border-t border-black/5 p-5">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-mist">
                    <span>Subtotal</span>
                    <span>{formatKES(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-mist">
                    <span>Delivery fee</span>
                    <span>{formatKES(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-lg font-bold">
                    <span>Total</span>
                    <span className="text-gold">{formatKES(total)}</span>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setDrawerOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-card bg-ink py-4 text-sm font-bold text-ivory shadow-float transition hover:bg-ink/85"
                >
                  Checkout · {formatKES(total)}
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
