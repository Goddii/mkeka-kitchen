import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Smartphone,
  StickyNote,
  User as UserIcon,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api, apiError } from "../api/client";
import { useCart } from "../context/CartContext";
import { useToast } from "./Toast";
import { formatKES, formatPhone } from "../utils/format";
import { MPESA_SIM_DELAY } from "../constants";
import WhatsAppButton from "./WhatsAppButton";
import DemoNotice from "./DemoNotice";

const STEPS = ["Delivery", "Review", "Payment", "Done"];
const PHONE_RE = /^(\+?254|0)?[71]\d{8}$/;

function normalizePhone(raw) {
  let p = (raw || "").replace(/[\s-]/g, "");
  if (!PHONE_RE.test(p)) return null;
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("0")) p = "254" + p.slice(1);
  if (p.length === 9) p = "254" + p;
  return /^254[71]\d{8}$/.test(p) ? p : null;
}

const inputAnim = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

export default function CheckoutModal() {
  const navigate = useNavigate();
  const { items, total, subtotal, deliveryFee, checkoutOpen, setCheckoutOpen, clearCart } = useCart();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({
    name: localStorage.getItem("mkeka_guest_name") || "",
    phone: localStorage.getItem("mkeka_guest_phone") || "",
    address: "",
    date: "",
    notes: "",
  }));
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState(null);
  const [paymentState, setPaymentState] = useState("idle");
  const [txId, setTxId] = useState("");
  const [payPhone, setPayPhone] = useState(form.phone);

  useEffect(() => {
    if (checkoutOpen) {
      setStep(0);
      setOrder(null);
      setPaymentState("idle");
      setErrors({});
    }
  }, [checkoutOpen]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validateDelivery = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!normalizePhone(form.phone)) errs.phone = "Enter a valid Kenyan phone (e.g. 0712 345 678)";
    if (!form.address.trim()) errs.address = "Delivery address is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const { data } = await api.post("/orders", {
        items: items.map((i) => ({ dish_id: i.dish_id, qty: i.qty })),
        guest_name: form.name.trim(),
        guest_phone: normalizePhone(form.phone),
        delivery_address: form.address.trim(),
        delivery_date: form.date || null,
        special_notes: form.notes.trim() || null,
      });
      localStorage.setItem("mkeka_guest_name", form.name.trim());
      localStorage.setItem("mkeka_guest_phone", normalizePhone(form.phone) || "");
      setOrder(data.order);
      setPayPhone(normalizePhone(form.phone) || "");
      setStep(2);
    } catch (err) {
      toast(apiError(err, "Could not place your order."), "error");
    } finally {
      setPlacing(false);
    }
  };

  const pay = () => {
    setPaymentState("sending");
    setTimeout(() => {
      const id = `SIM${String(Math.floor(Math.random() * 900000) + 100000)}`;
      setTxId(id);
      setPaymentState("success");
      api
        .post(`/orders/${order.id}/payment`, {
          mpesa_transaction_id: id,
          phone: normalizePhone(payPhone),
        })
        .catch(() => {});
    }, MPESA_SIM_DELAY);
  };

  const finish = () => {
    setCheckoutOpen(false);
    clearCart();
    navigate(`/order-success/${order.id}`, { state: { order } });
  };

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);

  return (
    <AnimatePresence>
      {checkoutOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCheckoutOpen(false)}
            className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-sm"
          />
          {/* Viewport-locked modal — flexbox centering with max-height constraint */}
          <div className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5">
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="pointer-events-auto flex max-h-[min(90dvh,700px)] w-full max-w-lg flex-col overflow-hidden rounded-card bg-ivory shadow-float"
              role="dialog"
              aria-modal="true"
              aria-label="Checkout"
            >
              {/* Header — never shrinks */}
              <div className="flex shrink-0 items-center justify-between border-b border-black/5 p-5">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">Checkout</h2>
                  <div className="mt-2 flex items-center gap-1.5">
                    {STEPS.map((label, i) => (
                      <div key={label} className="flex items-center gap-1.5">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition ${
                            i < step
                              ? "bg-gold text-ink"
                              : i === step
                              ? "bg-ink text-ivory"
                              : "bg-cream text-mist"
                          }`}
                        >
                          {i < step ? <Check className="h-3 w-3" /> : i + 1}
                        </span>
                        <span
                          className={`hidden text-[10px] font-semibold uppercase tracking-[0.1em] sm:block ${
                            i === step ? "text-ink" : "text-mist"
                          }`}
                        >
                          {label}
                        </span>
                        {i < STEPS.length - 1 && <span className="mx-0.5 h-px w-3 bg-black/10" />}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setCheckoutOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-field bg-black/5 transition hover:bg-black/10"
                  aria-label="Close checkout"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Body — scrolls internally; header + footer stay put */}
              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                <AnimatePresence mode="wait">
                  {/* STEP 0: Delivery */}
                  {step === 0 && (
                    <motion.div key="delivery" {...inputAnim} transition={{ duration: 0.25 }} className="space-y-4">
                      <div className="rounded-card bg-cream p-3 text-xs text-stone">
                        Guest checkout — no account needed. We'll remember your phone for next time.
                      </div>
                      <DemoNotice />
                      <div>
                        <label className="field-label">Full name</label>
                        <div className="relative">
                          <UserIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                          <input
                            className="field !pl-10"
                            placeholder="e.g. Achieng Omondi"
                            value={form.name}
                            onChange={set("name")}
                          />
                        </div>
                        {errors.name && <p className="mt-1 text-xs text-danger">{errors.name}</p>}
                      </div>
                      <div>
                        <label className="field-label">Phone (M-Pesa number)</label>
                        <div className="relative">
                          <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                          <input
                            className="field !pl-10"
                            placeholder="0712 345 678"
                            inputMode="tel"
                            value={form.phone}
                            onChange={set("phone")}
                          />
                        </div>
                        {errors.phone && <p className="mt-1 text-xs text-danger">{errors.phone}</p>}
                      </div>
                      <div>
                        <label className="field-label">Delivery address</label>
                        <div className="relative">
                          <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-mist" />
                          <textarea
                            className="field !pl-10"
                            rows={2}
                            placeholder="e.g. Riverside Drive, Nairobi — Gate 4"
                            value={form.address}
                            onChange={set("address")}
                          />
                        </div>
                        {errors.address && <p className="mt-1 text-xs text-danger">{errors.address}</p>}
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="field-label">Event date (optional)</label>
                          <div className="relative">
                            <CalendarDays className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                            <input
                              type="date"
                              min={today}
                              className="field !pl-10 [color-scheme:light]"
                              value={form.date}
                              onChange={set("date")}
                            />
                          </div>
                        </div>
                        <div>
                          <label className="field-label">Special notes</label>
                          <div className="relative">
                            <StickyNote className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                            <input
                              className="field !pl-10"
                              placeholder="e.g. Extra kachumbari"
                              value={form.notes}
                              onChange={set("notes")}
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 1: Review */}
                  {step === 1 && (
                    <motion.div key="review" {...inputAnim} transition={{ duration: 0.25 }}>
                      <ul className="space-y-3">
                        {items.map((item) => (
                          <li key={item.dish_id} className="flex items-center gap-3 rounded-card bg-cream p-3">
                            <img src={item.image_url} alt={item.name} loading="lazy" className="h-12 w-12 rounded-field object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">{item.name}</p>
                              <p className="text-xs text-mist">x{item.qty}</p>
                            </div>
                            <span className="text-sm font-bold">{formatKES(item.price * item.qty)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 space-y-1.5 rounded-card bg-cream p-4 text-sm">
                        <div className="flex justify-between text-mist">
                          <span>Subtotal</span><span>{formatKES(subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-mist">
                          <span>Delivery</span><span>{formatKES(deliveryFee)}</span>
                        </div>
                        <div className="flex justify-between pt-1 text-base font-bold">
                          <span>Total</span><span className="text-gold">{formatKES(total)}</span>
                        </div>
                      </div>
                      <div className="mt-3 text-xs text-stone">
                        {form.address} · {form.name}
                        {form.date && <> · {form.date}</>}
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: M-Pesa */}
                  {step === 2 && order && (
                    <motion.div key="payment" {...inputAnim} transition={{ duration: 0.25 }}>
                      <div className="overflow-hidden rounded-card border border-black/5">
                        <div className="flex items-center justify-between gap-4 bg-cream p-5">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-mist">
                              M-Pesa · STK Push (demo)
                            </p>
                            <p className="mt-1 text-2xl font-bold text-ink">{formatKES(total)}</p>
                            <p className="text-xs text-mist">
                              Pay to <span className="font-bold text-ink">MKEKA KITCHEN</span>
                            </p>
                          </div>
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-safaricom/15">
                            <Smartphone className="h-5 w-5 text-safaricom" />
                          </span>
                        </div>
                        <div className="space-y-4 bg-ivory p-5">
                          <div>
                            <label className="field-label">M-Pesa number</label>
                            <div className="relative">
                              <Smartphone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                              <input
                                className="field !pl-10"
                                inputMode="tel"
                                value={payPhone}
                                onChange={(e) => setPayPhone(e.target.value)}
                              />
                            </div>
                          </div>

                          {paymentState === "idle" && (
                            <button
                              onClick={pay}
                              className="flex w-full items-center justify-center gap-2 rounded-card bg-safaricom py-4 text-sm font-bold text-white shadow-float transition hover:brightness-110"
                            >
                              <Smartphone className="h-4 w-4" />
                              Request Payment
                            </button>
                          )}
                          {paymentState === "sending" && (
                            <div className="flex w-full flex-col items-center gap-2 rounded-card bg-cream py-4">
                              <Loader2 className="h-6 w-6 animate-spin text-safaricom" />
                              <p className="text-sm font-bold">STK push sent to {formatPhone(payPhone)}...</p>
                              <p className="text-xs text-mist">Enter your M-Pesa PIN on your phone (simulated)</p>
                            </div>
                          )}
                          {paymentState === "success" && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="flex flex-col items-center gap-1 rounded-card border border-gold/30 bg-gold/10 py-4 text-center"
                            >
                              <CheckCircle2 className="h-8 w-8 text-gold" />
                              <p className="text-sm font-bold text-gold">Payment received!</p>
                              <p className="text-xs text-stone">
                                Ref {txId} · {formatKES(total)} paid to MKEKA KITCHEN
                              </p>
                            </motion.div>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 text-center text-[10px] text-mist">
                        Demo placeholder — swap for real Safaricom Daraja / M-Pesa API integration.
                      </p>
                    </motion.div>
                  )}

                  {/* STEP 3: Success */}
                  {step === 3 && order && (
                    <motion.div key="success" {...inputAnim} transition={{ duration: 0.25 }} className="flex flex-col items-center text-center">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
                        className="flex h-20 w-20 items-center justify-center rounded-full bg-gold/15"
                      >
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.3, type: "spring", stiffness: 300 }}
                          className="flex h-14 w-14 items-center justify-center rounded-full bg-gold"
                        >
                          <Check className="h-7 w-7 text-white" strokeWidth={3} />
                        </motion.div>
                      </motion.div>
                      <h3 className="mt-4 text-2xl font-bold tracking-tight">Order #{order.id} confirmed!</h3>
                      <p className="mt-1 text-sm text-mist">
                        Asante, {order.guest_name}! We've started preparing your order.
                      </p>
                      <div className="mt-4 w-full rounded-card bg-cream p-4 text-left text-sm">
                        <div className="flex justify-between"><span className="text-mist">Items</span><span className="font-bold">{order.items.length}</span></div>
                        <div className="mt-1 flex justify-between"><span className="text-mist">Total</span><span className="font-bold text-gold">{formatKES(order.total_amount)}</span></div>
                        <div className="mt-1 flex justify-between"><span className="text-mist">Status</span><span className="font-bold text-gold">Paid</span></div>
                      </div>
                      <div className="mt-4 w-full">
                        <WhatsAppButton orderId={order.id} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer nav — pinned; never shrinks */}
              {step < 3 && (
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-black/5 p-5">
                  <button
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    disabled={step === 0}
                    className="flex items-center gap-1.5 rounded-pill px-5 py-2.5 text-sm font-bold text-stone transition hover:text-ink disabled:opacity-30"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  {step === 0 && (
                    <button
                      onClick={() => validateDelivery() && setStep(1)}
                      className="flex items-center gap-1.5 rounded-pill bg-ink px-6 py-2.5 text-sm font-bold text-ivory transition hover:bg-ink/85"
                    >
                      Continue <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {step === 1 && (
                    <button
                      onClick={placeOrder}
                      disabled={placing}
                      className="flex items-center gap-1.5 rounded-pill bg-ink px-6 py-2.5 text-sm font-bold text-ivory transition hover:bg-ink/85 disabled:opacity-60"
                    >
                      {placing && <Loader2 className="h-4 w-4 animate-spin" />}
                      Place order · {formatKES(total)}
                    </button>
                  )}
                  {step === 2 && paymentState === "success" && (
                    <button
                      onClick={() => setStep(3)}
                      className="flex items-center gap-1.5 rounded-pill bg-ink px-6 py-2.5 text-sm font-bold text-ivory transition hover:bg-ink/85"
                    >
                      View confirmation <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {step === 2 && paymentState === "sending" && (
                    <span className="text-sm font-bold text-mist">Waiting for PIN...</span>
                  )}
                </div>
              )}
              {step === 3 && (
                <div className="shrink-0 border-t border-black/5 p-5">
                  <button
                    onClick={finish}
                    className="w-full rounded-card bg-ink py-3.5 text-sm font-bold text-ivory transition hover:bg-ink/85"
                  >
                    View order details
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
