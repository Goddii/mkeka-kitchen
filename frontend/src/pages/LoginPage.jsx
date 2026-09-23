import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ChefHat, Loader2, LogIn, UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiError } from "../api/client";
import { useToast } from "../components/Toast";
import BottomNav from "../components/BottomNav";

const PHONE_RE = /^(\+?254|0)?[71]\d{8}$/;

function normalize(raw) {
  let p = (raw || "").replace(/[\s-]/g, "");
  if (!PHONE_RE.test(p)) return null;
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("0")) p = "254" + p.slice(1);
  if (p.length === 9) p = "254" + p;
  return /^254[71]\d{8}$/.test(p) ? p : null;
}

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { login, register, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!normalize(phone)) {
      toast("Enter a valid Kenyan phone number.", "error");
      return;
    }
    if (!password) {
      toast("Enter your password.", "error");
      return;
    }
    setBusy(true);
    try {
      const user =
        mode === "login"
          ? await login(phone, password)
          : await register({ phone, name, password });
      toast(mode === "login" ? `Karibu tena, ${user.name?.split(" ")[0]}!` : "Account created — karibu!");
      navigate(isAdmin || user.is_admin ? "/admin" : "/");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] pb-32">
      <div className="kitchen-bg fixed inset-0 -z-20" aria-hidden="true" />

      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 pt-24">
        <Link
          to="/"
          className="mb-6 flex w-fit items-center gap-2 rounded-pill px-4 py-2 text-xs font-bold text-stone transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.43, 0.13, 0.23, 0.96] }}
          className="card p-6 sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-card bg-cream">
              <ChefHat className="h-6 w-6 text-gold" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Karibu!</h1>
              <p className="text-xs text-mist">Orders + faster checkout await.</p>
            </div>
          </div>

          {/* Mode switch */}
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-card bg-cream p-1">
            {["login", "register"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`relative rounded-field py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                  mode === m ? "text-ivory" : "text-mist"
                }`}
              >
                {mode === m && (
                  <motion.span
                    layoutId="auth-mode"
                    className="absolute inset-0 rounded-field bg-ink"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{m === "login" ? "Login" : "Register"}</span>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label className="field-label">
                  Name <span className="text-gold">*</span>
                </label>
                <input
                  className="field"
                  required
                  placeholder="e.g. Achieng Omondi"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
            <div>
              <label className="field-label">Phone</label>
              <input
                className="field"
                placeholder="0712 345 678"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">
                Password
                {mode === "register" && <span className="ml-1 text-gold">*</span>}
              </label>
              <input
                type="password"
                className="field"
                required={mode === "register"}
                placeholder={mode === "register" ? "Create a password" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-card bg-ink py-4 text-sm font-bold text-ivory transition hover:bg-ink/85 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "login" ? (
                <LogIn className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {mode === "login" ? "Login" : "Create account"}
            </motion.button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-mist">
            <span>Prefer to browse?</span>
            <Link to="/" className="font-bold text-stone hover:text-ink">
              Continue as guest
            </Link>
          </div>
        </motion.div>

        <p className="mt-6 text-center text-[11px] text-mist">
          Demo admin — phone <span className="font-bold text-stone">+254 700 000 000</span> · password{" "}
          <span className="font-bold text-stone">admin123</span>
        </p>
      </main>

      <BottomNav className="fixed inset-x-0 bottom-6" />
    </div>
  );
}
