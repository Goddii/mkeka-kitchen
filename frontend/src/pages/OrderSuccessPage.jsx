import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarDays, Check, MapPin, StickyNote } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatKES } from "../utils/format";
import WhatsAppButton from "../components/WhatsAppButton";
import BottomNav from "../components/BottomNav";
import { DELIVERY_FEE } from "../constants";

export default function OrderSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthed } = useAuth();
  const [order, setOrder] = useState(location.state?.order || null);

  useEffect(() => {
    if (order) return;
    // Guests prove ownership with the phone number saved at checkout.
    const guestPhone = localStorage.getItem("mkeka_guest_phone");
    if (!isAuthed && !guestPhone) return;
    api
      .get(`/orders/${id}`, { params: isAuthed ? {} : { phone: guestPhone } })
      .then(({ data }) => setOrder(data.order))
      .catch(() => {});
  }, [id, isAuthed, order]);

  if (!order) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-gold/15"
        >
          <Check className="h-9 w-9 text-gold" strokeWidth={3} />
        </motion.div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">Order placed!</h1>
        <p className="mt-2 max-w-sm text-sm text-mist">
          {isAuthed
            ? `Loading order #${id} details...`
            : "Your guest order was received. Check WhatsApp for the summary from the checkout screen."}
        </p>
        <Link to="/" className="mt-8 rounded-pill bg-ink px-6 py-3 text-sm font-bold text-ivory">
          Back to the kitchen
        </Link>
        <BottomNav className="fixed inset-x-0 bottom-6" />
      </div>
    );
  }

  const items = order.items || [];

  return (
    <div className="relative min-h-[100dvh] pb-40">
      <div className="kitchen-bg fixed inset-0 -z-20" aria-hidden="true" />

      <main className="mx-auto max-w-xl px-5 pt-28">
        {/* Success animation */}
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 16 }}
            className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-gold/25 bg-gold/10"
          >
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.25, type: "spring", stiffness: 300 }}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-gold"
            >
              <Check className="h-8 w-8 text-white" strokeWidth={3.5} />
            </motion.span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              Order confirmed
            </p>
            <h1 className="mt-1 text-4xl font-bold tracking-tight">
              Mkeka Order #{order.id}
            </h1>
            <p className="mt-2 text-sm text-mist">
              Asante{order.guest_name ? `, ${order.guest_name.split(" ")[0]}` : ""}! Our chefs are at the jiko already.
            </p>
          </motion.div>
        </div>

        {/* Order summary */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card mt-8 overflow-hidden"
        >
          <div className="border-b border-black/5 p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.1em] text-mist">Your order</h2>
          </div>
          <ul className="space-y-3 p-5">
            {items.map((item) => (
              <li key={item.dish_id} className="flex items-center gap-3">
                <span className="text-xs font-bold text-mist">x{item.qty}</span>
                <span className="flex-1 text-sm font-bold">{item.name}</span>
                <span className="text-sm text-stone">{formatKES(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1.5 border-t border-black/5 p-5 text-sm">
            <div className="flex justify-between text-mist">
              <span>Delivery</span><span>{formatKES(DELIVERY_FEE)}</span>
            </div>
            <div className="flex justify-between pt-1 text-lg font-bold">
              <span>Total</span><span className="text-gold">{formatKES(order.total_amount)}</span>
            </div>
          </div>
        </motion.section>

        {/* Delivery info */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.62 }}
          className="card mt-4 grid grid-cols-1 gap-3 p-5 text-sm sm:grid-cols-2"
        >
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mist">Delivery</p>
              <p className="mt-0.5 text-ink">{order.delivery_address || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mist">Event date</p>
              <p className="mt-0.5 text-ink">
                {order.delivery_date ? new Date(order.delivery_date).toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" }) : "ASAP"}
              </p>
            </div>
          </div>
          {order.special_notes && (
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mist">Notes</p>
                <p className="mt-0.5 text-ink">{order.special_notes}</p>
              </div>
            </div>
          )}
        </motion.section>

        {/* WhatsApp actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.74 }}
          className="card mt-4 p-5"
        >
          <p className="mb-3 text-sm font-bold">
            Share your order summary on WhatsApp <span className="text-mist">— it's ready formatted</span>
          </p>
          <WhatsAppButton orderId={order.id} />
        </motion.div>

        <div className="mt-6 flex justify-center">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-pill px-6 py-3 text-sm font-bold text-stone transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to the kitchen
          </Link>
        </div>
      </main>

      <BottomNav className="fixed inset-x-0 bottom-6" />
    </div>
  );
}
