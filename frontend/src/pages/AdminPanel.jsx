import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Banknote,
  Bell,
  CalendarDays,
  ChefHat,
  ClipboardList,
  Home,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  TrendingUp,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api, apiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { formatKES } from "../utils/format";
import { BRAND_GOLD, IS_DEMO } from "../constants";
import CateringStats from "./admin/CateringStats";
import EventsTab from "./admin/EventsTab";
import ImageUploadBox from "./admin/ImageUploadBox";
import LeadsTab from "./admin/LeadsTab";
import DeliveriesTab from "./admin/DeliveriesTab";

const STATUSES = ["pending", "paid", "preparing", "delivered"];

const TABS = [
  { key: "dashboard", label: "Home", icon: Home, description: "Orders, revenue, and the catering pipeline." },
  { key: "orders", label: "Operations", icon: ClipboardList, description: "Platter orders and their status." },
  { key: "events", label: "Plans", icon: CalendarDays, description: "Booked events by date." },
  { key: "deliveries", label: "Riders", icon: Truck, description: "Drivers and live delivery tracking." },
  { key: "leads", label: "Leads", icon: Inbox, description: "Quote requests and contact messages." },
  { key: "dishes", label: "Menu", icon: UtensilsCrossed, description: "Menu items and photos." },
];

const TAB_DESCRIPTIONS = Object.fromEntries(TABS.map((t) => [t.key, t.description]));

const emptyForm = {
  name: "",
  subtitle: "",
  description: "",
  ingredients: "",
  price: "",
  rating: "4.5",
  chef_name: "",
  chef_bio: "",
  chef_venue: "",
  image_url: "",
  accent_color: BRAND_GOLD,
  category: "main",
  rank: "0",
  likes: "0",
  is_available: true,
};

const EASE_OUT = [0.23, 1, 0.32, 1];

const NAIROBI = [-1.286389, 36.817223];

function makeDot(color) {
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:12px;height:12px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.35)"></span>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });
}
const goldDot = makeDot("#B8960E");

export default function AdminPanel() {
  const { isAuthed, isAdmin, user, login, logout } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [dishSearch, setDishSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, dishesRes, ordersRes, driversRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/dishes"),
        api.get("/admin/orders", { params: statusFilter ? { status: statusFilter } : {} }),
        api.get("/admin/drivers").catch(() => ({ data: { drivers: [] } })),
      ]);
      setStats(statsRes.data);
      setDishes(dishesRes.data.dishes);
      setOrders(ordersRes.data.orders);
      setDrivers(driversRes.data.drivers || []);
    } catch (err) {
      toast(apiError(err, "Failed to load admin data."), "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    if (isAuthed && isAdmin) load();
  }, [isAuthed, isAdmin, load]);

  // Poll drivers while on dashboard
  useEffect(() => {
    if (!isAuthed || !isAdmin) return;
    const id = setInterval(() => {
      api.get("/admin/drivers").then((r) => setDrivers(r.data.drivers || [])).catch(() => {});
    }, 15000);
    return () => clearInterval(id);
  }, [isAuthed, isAdmin]);

  const doLogin = async (e) => {
    e.preventDefault();
    setLoginBusy(true);
    try {
      await login(loginPhone, loginPassword);
      toast("Karibu tena, Admin!");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setLoginBusy(false);
    }
  };

  const openForm = (dish) => {
    if (dish) {
      setEditingId(dish.id);
      setForm({
        name: dish.name,
        subtitle: dish.subtitle || "",
        description: dish.description || "",
        ingredients: (dish.ingredients || []).join(", "),
        price: String(dish.price),
        rating: String(dish.rating),
        chef_name: dish.chef_name || "",
        chef_bio: dish.chef_bio || "",
        chef_venue: dish.chef_venue || "",
        image_url: dish.image_url || "",
        accent_color: dish.accent_color,
        category: dish.category,
        rank: String(dish.rank),
        likes: String(dish.likes),
        is_available: dish.is_available,
      });
    } else {
      setEditingId(null);
      setForm(emptyForm);
    }
    setFormOpen(true);
  };

  const saveDish = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        accent_color: BRAND_GOLD,
        price: Number(form.price) || 0,
        rating: Number(form.rating) || 4.5,
        rank: Number(form.rank) || 0,
        likes: Number(form.likes) || 0,
      };
      if (editingId) {
        await api.put(`/admin/dishes/${editingId}`, payload);
        toast("Dish updated.");
      } else {
        await api.post("/admin/dishes", payload);
        toast("Dish added.");
      }
      setFormOpen(false);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteDish = async (dish) => {
    if (!window.confirm(`Delete "${dish.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/dishes/${dish.id}`);
      toast(`${dish.name} deleted.`);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  };

  const reseed = async () => {
    if (!window.confirm("Reset all dishes to the 10 demo dishes? Existing dishes will be deleted.")) return;
    setSeeding(true);
    try {
      await api.post("/admin/seed");
      toast("Demo data restored.");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setSeeding(false);
    }
  };

  const updateStatus = async (order, status) => {
    try {
      await api.put(`/admin/orders/${order.id}`, { status });
      toast(`Order #${order.id} → ${status}`);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  };

  // ---- Derived data -------------------------------------------------------
  const preparingCount = orders.filter((o) => o.status === "preparing").length;
  const outCount = orders.filter((o) => o.status === "paid").length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;

  const monthCounts = useMemo(() => {
    const counts = new Array(12).fill(0);
    orders.forEach((o) => {
      if (!o.created_at) return;
      const d = new Date(o.created_at);
      if (isNaN(d.getTime())) return;
      counts[d.getMonth()] += 1;
    });
    return counts;
  }, [orders]);
  const maxMonth = Math.max(1, ...monthCounts);
  const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const filteredDishes = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    if (!q) return dishes;
    return dishes.filter((d) => d.name.toLowerCase().includes(q) || (d.subtitle || "").toLowerCase().includes(q));
  }, [dishes, dishSearch]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  // ---- Gates ----------------------------------------------------------------
  if (!isAuthed) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-cream px-5">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: EASE_OUT }}
          onSubmit={doLogin}
          className="card w-full max-w-sm p-7"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-field bg-gold/10 text-gold">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Admin login</h1>
              <p className="text-xs text-stone">Mkeka Kitchen management</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            <input
              className="field"
              aria-label="Phone number"
              autoComplete="username"
              placeholder="Phone (e.g. 0700 000 000)"
              value={loginPhone}
              onChange={(e) => setLoginPhone(e.target.value)}
            />
            <input
              type="password"
              className="field"
              aria-label="Password"
              autoComplete="current-password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
            <button
              disabled={loginBusy}
              className="flex w-full items-center justify-center gap-2 rounded-card bg-ink py-3.5 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.97] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Enter admin panel
            </button>
            {IS_DEMO && (
              <p className="text-center text-[11px] text-stone">
                Demo: +254 700 000 000 / admin123
              </p>
            )}
          </div>
        </motion.form>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-cream px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-field bg-danger/10 text-danger">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Access denied</h1>
        <p className="mt-2 text-sm text-stone">
          This area is for Mkeka Kitchen admins only, {user?.name}.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-pill bg-ink px-6 py-3 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.97]"
        >
          Back home
        </Link>
      </div>
    );
  }

  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];

  return (
    <div className="min-h-[100dvh] bg-[#F2F0EC] text-ink">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B35] to-[#E63946] text-white">
              <ChefHat className="h-5 w-5" />
            </span>
            <span className="hidden text-lg font-bold tracking-tight sm:block">Mkeka</span>
          </div>
          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "page" : undefined}
                className={`flex items-center gap-2 rounded-pill px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                  tab === t.key
                    ? "bg-gradient-to-r from-[#FF6B35] to-[#E63946] text-white shadow-sm"
                    : "text-stone hover:bg-black/5 hover:text-ink"
                } active:scale-[0.98]`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <button className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5 text-stone transition-colors duration-150 hover:bg-black/10 hover:text-ink">
              <Search className="h-4 w-4" />
            </button>
            <button className="relative flex h-9 w-9 items-center justify-center rounded-full bg-black/5 text-stone transition-colors duration-150 hover:bg-black/10 hover:text-ink">
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E63946]" />
              <Bell className="h-4 w-4" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FFB347] to-[#FF6B35] text-sm font-bold text-white">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
        {/* Mobile tabs */}
        <div className="flex gap-1 overflow-x-auto border-t border-black/5 px-3 py-2 md:hidden no-scrollbar">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-current={tab === t.key ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                tab === t.key ? "bg-gradient-to-r from-[#FF6B35] to-[#E63946] text-white" : "text-stone hover:text-ink"
              } active:scale-[0.98]`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px] gap-4 px-4 py-4 lg:px-6">
        {/* Left icon sidebar */}
        <aside className="hidden w-16 shrink-0 lg:block">
          <div className="sticky top-20 flex flex-col items-center gap-3 rounded-2xl bg-white p-2 shadow-card">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                title={t.label}
                aria-current={tab === t.key ? "page" : undefined}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150 ${
                  tab === t.key
                    ? "bg-gradient-to-br from-[#FF6B35] to-[#E63946] text-white shadow-md"
                    : "text-stone hover:bg-black/5 hover:text-ink"
                } active:scale-[0.95]`}
              >
                <t.icon className="h-5 w-5" />
              </button>
            ))}
            <div className="my-1 h-px w-8 bg-black/5" />
            <Link
              to="/"
              title="Back to site"
              className="flex h-11 w-11 items-center justify-center rounded-full text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <button
              onClick={() => logout?.()}
              title="Log out"
              className="flex h-11 w-11 items-center justify-center rounded-full text-stone transition-colors duration-150 hover:bg-danger/10 hover:text-danger"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {tab === "leads" && <LeadsTab />}
          {tab === "events" && <EventsTab />}
          {tab === "deliveries" && <DeliveriesTab />}
          {tab === "orders" && (
            <div className="mt-2">
              <div className="mb-4 flex flex-wrap gap-1 rounded-field bg-white/60 p-1">
                <button
                  onClick={() => setStatusFilter("")}
                  className={`rounded-field px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    !statusFilter ? "bg-ink text-ivory" : "text-stone hover:text-ink"
                  } active:scale-[0.98]`}
                >
                  All
                </button>
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s === statusFilter ? "" : s)}
                    className={`rounded-field px-3 py-1.5 text-xs font-semibold capitalize transition-colors duration-150 ${
                      statusFilter === s ? "bg-ink text-ivory" : "text-stone hover:text-ink"
                    } active:scale-[0.98]`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="card overflow-x-auto">
                {orders.length === 0 ? (
                  <p className="p-10 text-center text-sm text-stone">No orders yet — the jiko waits.</p>
                ) : (
                  <table className="w-full min-w-[800px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-black/5 text-xs font-semibold text-stone">
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {orders.map((o) => (
                        <tr key={o.id} className="transition-colors duration-150 hover:bg-black/[0.03]">
                          <td className="px-4 py-3 font-bold tabular-nums">#{o.id}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{o.guest_name || "Guest"}</p>
                            <p className="text-xs text-stone">{o.guest_phone || "—"}</p>
                          </td>
                          <td className="px-4 py-3 text-ink/80">
                            {(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(", ") || "—"}
                          </td>
                          <td className="px-4 py-3 font-semibold text-gold tabular-nums">
                            {formatKES(o.total_amount)}
                          </td>
                          <td className="px-4 py-3 text-stone">
                            {o.created_at
                              ? new Date(o.created_at).toLocaleDateString("en-KE", {
                                  day: "numeric",
                                  month: "short",
                                })
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={o.status}
                              onChange={(e) => updateStatus(o, e.target.value)}
                              className="rounded-field border border-black/10 bg-white px-3 py-2 text-xs font-semibold capitalize text-ink transition-colors duration-150 focus:border-ink/20"
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s} className="bg-white text-ink">
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
          {tab === "dishes" && (
            <div className="mt-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-stone">{dishes.length} dishes on the menu</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={reseed}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 rounded-field px-4 py-2.5 text-sm font-semibold text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink disabled:opacity-50 active:scale-[0.98]"
                  >
                    <RefreshCw className={`h-4 w-4 ${seeding ? "animate-spin" : ""}`} />
                    Reset demo data
                  </button>
                  <button
                    onClick={() => openForm(null)}
                    className="inline-flex items-center gap-2 rounded-field bg-gradient-to-r from-[#FF6B35] to-[#E63946] px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:opacity-90 active:scale-[0.98]"
                  >
                    <Plus className="h-4 w-4" /> Add dish
                  </button>
                </div>
              </div>
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/5 text-xs font-semibold text-stone">
                      <th className="px-4 py-3">Dish</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Rating</th>
                      <th className="px-4 py-3">Rank</th>
                      <th className="px-4 py-3">Available</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {dishes.map((d) => (
                      <tr key={d.id} className="transition-colors duration-150 hover:bg-black/[0.03]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={d.image_url}
                              alt={d.name}
                              loading="lazy"
                              className="h-11 w-11 rounded-field object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{d.name}</p>
                              <p className="truncate text-xs text-stone">{d.chef_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 capitalize text-stone">{d.category}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">{formatKES(d.price)}</td>
                        <td className="px-4 py-3 tabular-nums text-ink/80">{d.rating.toFixed(1)}</td>
                        <td className="px-4 py-3 tabular-nums text-ink/80">{d.rank || "—"}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-pill px-2.5 py-1 text-[11px] font-semibold ${
                              d.is_available ? "bg-gold/15 text-[#7a6309]" : "bg-danger/10 text-danger"
                            }`}
                          >
                            {d.is_available ? "Yes" : "No"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openForm(d)}
                              className="flex h-8 w-8 items-center justify-center rounded-field bg-black/5 transition-colors duration-150 hover:bg-black/10 active:scale-[0.95]"
                              aria-label={`Edit ${d.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteDish(d)}
                              className="flex h-8 w-8 items-center justify-center rounded-field bg-danger/10 text-danger transition-colors duration-150 hover:bg-danger hover:text-white active:scale-[0.95]"
                              aria-label={`Delete ${d.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {dishes.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-stone">
                          No dishes yet. Add one to get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {tab === "dashboard" && (
            <div className="space-y-4">
              {/* Search + metric cards */}
              <div className="flex flex-col gap-4 xl:flex-row">
                <div className="flex flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-card">
                  <Search className="h-5 w-5 text-stone" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search restaurants or dishes"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-mist"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    { label: "Preparing", value: preparingCount, icon: ChefHat, tint: "#FF6B35" },
                    { label: "Out for Delivery", value: outCount, icon: Truck, tint: "#3B82F6" },
                    { label: "Delivered", value: deliveredCount, icon: Package, tint: "#22C55E" },
                  ].map((c) => (
                    <div key={c.label} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card">
                      <div>
                        <div className="text-3xl font-bold tabular-nums">{String(c.value).padStart(2, "0")}</div>
                        <div className="mt-1 text-xs font-medium text-stone">{c.label}</div>
                        <div className="mt-1 text-xs font-semibold text-emerald-600">↑ live</div>
                      </div>
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
                        style={{ background: `linear-gradient(135deg, ${c.tint}, ${c.tint}99)` }}
                      >
                        <c.icon className="h-7 w-7" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery tracking + order trends */}
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {/* Delivery tracking */}
                <div className="overflow-hidden rounded-2xl bg-white shadow-card">
                  <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#E63946]" />
                      <span className="text-sm font-semibold">Delivery Tracking</span>
                    </div>
                    <span className="rounded-pill bg-gradient-to-r from-[#FF6B35] to-[#E63946] px-3 py-1 text-xs font-semibold text-white">
                      Live
                    </span>
                  </div>
                  <div className="h-[260px] w-full">
                    <MapContainer center={NAIROBI} zoom={12} style={{ height: "100%", width: "100%" }} zoomControl={false}>
                      <TileLayer
                        attribution='&copy; OpenStreetMap'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {drivers.map((d) =>
                        d.last_lat != null && d.last_lng != null ? (
                          <Marker key={`d-${d.id}`} position={[d.last_lat, d.last_lng]} icon={goldDot} />
                        ) : null
                      )}
                      {orders.map((o) =>
                        o.delivery_lat != null && o.delivery_lng != null ? (
                          <Marker
                            key={`o-${o.id}`}
                            position={[o.delivery_lat, o.delivery_lng]}
                            icon={makeDot("#9F1239")}
                          />
                        ) : null
                      )}
                    </MapContainer>
                  </div>
                  <div className="px-4 py-2 text-xs text-stone">WESTERN AVENUE · live driver positions</div>
                </div>

                {/* Order trends */}
                <div className="rounded-2xl bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">Order Trends</div>
                      <div className="text-xs font-semibold text-emerald-600">+{orders.length} this month</div>
                    </div>
                    <button className="flex items-center gap-1 rounded-pill bg-black/5 px-3 py-1.5 text-xs font-semibold text-stone">
                      Monthly <span className="text-[10px]">▼</span>
                    </button>
                  </div>
                  <div className="mt-4 flex h-44 items-end gap-1.5">
                    {monthCounts.map((c, i) => {
                      const h = (c / maxMonth) * 100;
                      const isMax = c === Math.max(...monthCounts) && c > 0;
                      return (
                        <div key={i} className="flex flex-1 flex-col items-center gap-1" title={`${monthLabels[i]}: ${c} orders`}>
                          {isMax && c > 0 && (
                            <div className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-ivory">
                              {c}
                            </div>
                          )}
                          <div
                            className={`w-full rounded-t-md transition-all duration-300 ${
                              isMax ? "bg-gradient-to-t from-[#FF6B35] to-[#FFB347]" : "bg-[#EDE7DD]"
                            }`}
                            style={{ height: `${Math.max(4, h)}%` }}
                          />
                          <div className="text-[10px] text-stone">{monthLabels[i]}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Popular items */}
              <div className="rounded-2xl bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-semibold">Popular Items</div>
                  <div className="flex flex-1 items-center gap-3 sm:max-w-md">
                    <div className="flex flex-1 items-center gap-2 rounded-pill bg-[#F2F0EC] px-3 py-2">
                      <Search className="h-4 w-4 text-stone" />
                      <input
                        value={dishSearch}
                        onChange={(e) => setDishSearch(e.target.value)}
                        placeholder="Search restaurants, dishes"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-mist"
                      />
                    </div>
                    <button
                      onClick={() => openForm(null)}
                      className="inline-flex items-center gap-1.5 rounded-pill bg-gradient-to-r from-[#FF6B35] to-[#E63946] px-4 py-2 text-xs font-bold text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add to Menu
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredDishes.map((d) => (
                    <div key={d.id} className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition-shadow duration-150 hover:shadow-card">
                      <div className="relative">
                        <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-pill bg-white/90 px-2 py-0.5 text-[11px] font-semibold shadow-sm">
                          <Star className="h-3 w-3 fill-[#FFB347] text-[#FFB347]" />
                          {d.rating.toFixed(1)}
                        </span>
                        <img
                          src={d.image_url}
                          alt={d.name}
                          loading="lazy"
                          className="h-40 w-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <div className="text-sm font-semibold">{d.name}</div>
                        <div className="mt-0.5 line-clamp-1 text-xs text-stone">{d.subtitle || d.description}</div>
                        <div className="mt-2 flex items-center justify-between">
                          <div>
                            <span className="text-sm font-bold text-ink">{formatKES(d.price)}</span>
                          </div>
                          <button
                            onClick={() => openForm(d)}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#FF6B35] to-[#E63946] text-white transition-opacity duration-150 hover:opacity-90 active:scale-[0.95]"
                          >
                            <Truck className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredDishes.length === 0 && (
                    <div className="col-span-full py-10 text-center text-sm text-stone">No dishes match.</div>
                  )}
                </div>
              </div>

              <CateringStats onOpenTab={setTab} />
            </div>
          )}
        </main>

        {/* Right sidebar (dashboard only) */}
        {tab === "dashboard" && (
          <aside className="hidden w-80 shrink-0 xl:block">
            <div className="sticky top-20 space-y-4">
              <div className="overflow-hidden rounded-2xl bg-white shadow-card">
                <div className="h-44 w-full">
                  <MapContainer center={NAIROBI} zoom={12} style={{ height: "100%", width: "100%" }} zoomControl={false}>
                    <TileLayer
                      attribution='&copy; OpenStreetMap'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {drivers.map((d) =>
                      d.last_lat != null && d.last_lng != null ? (
                        <Marker key={`rd-${d.id}`} position={[d.last_lat, d.last_lng]} icon={goldDot} />
                      ) : null
                    )}
                  </MapContainer>
                </div>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-card">
                <div className="text-sm font-semibold">Recent Orders</div>
                <div className="mt-3 space-y-4">
                  {recentOrders.map((o) => (
                    <div key={o.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FFB347] to-[#FF6B35] text-xs font-bold text-white">
                            {(o.guest_name || "G").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold">{o.guest_name || "Guest"}</span>
                              <span className="rounded-pill bg-gradient-to-r from-[#FF6B35] to-[#E63946] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                VIP
                              </span>
                            </div>
                            <div className="text-[10px] text-stone">
                              {o.created_at
                                ? new Date(o.created_at).toLocaleString("en-KE", {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "—"}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => setTab("orders")}
                          className="rounded-pill bg-gradient-to-r from-[#FF6B35] to-[#E63946] px-2.5 py-1 text-[10px] font-bold text-white transition-opacity duration-150 hover:opacity-90"
                        >
                          View
                        </button>
                      </div>
                      <div className="space-y-1.5 pl-10">
                        {(o.items || []).map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <img
                                src={dishes.find((d) => d.name === it.name)?.image_url || ""}
                                alt=""
                                className="h-6 w-6 rounded-md object-cover bg-cream"
                              />
                              <span className="text-stone">{it.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-stone">{it.qty}x</span>
                              <span className="font-semibold">{formatKES(it.price || 0)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {recentOrders.length === 0 && (
                    <p className="text-center text-xs text-stone">No orders yet.</p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Dish form modal */}
      <AnimatePresence>
        {formOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              onClick={() => setFormOpen(false)}
              className="fixed inset-0 z-[9998] bg-ink/40 backdrop-blur-sm"
            />
            <div className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-5">
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="pointer-events-auto relative z-[9999] max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card bg-ivory shadow-float"
                role="dialog"
                aria-modal="true"
                aria-label={editingId ? "Edit dish" : "Add dish"}
              >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/5 bg-ivory px-5 py-4">
                  <h2 className="text-lg font-bold tracking-tight">
                    {editingId ? "Edit dish" : "Add dish"}
                  </h2>
                  <button
                    onClick={() => setFormOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-field bg-black/5 transition-colors duration-150 hover:bg-black/10 active:scale-[0.95]"
                    aria-label="Close form"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <form onSubmit={saveDish} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="field-label">Name *</label>
                    <input
                      required
                      className="field"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Nyama Choma"
                    />
                  </div>
                  <div>
                    <label className="field-label">Subtitle</label>
                    <input
                      className="field"
                      value={form.subtitle}
                      onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                      placeholder="With Kachumbari"
                    />
                  </div>
                  <div>
                    <label className="field-label">Price (KES) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      className="field"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="850"
                    />
                  </div>
                  <div>
                    <label className="field-label">Category</label>
                    <select
                      className="field"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="main" className="bg-white text-ink">
                        main
                      </option>
                      <option value="snack" className="bg-white text-ink">
                        snack
                      </option>
                      <option value="drink" className="bg-white text-ink">
                        drink
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Rank (0 = unranked)</label>
                    <input
                      type="number"
                      min="0"
                      className="field"
                      value={form.rank}
                      onChange={(e) => setForm({ ...form, rank: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label">Description</label>
                    <textarea
                      className="field"
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label">Ingredients (comma separated)</label>
                    <input
                      className="field"
                      value={form.ingredients}
                      onChange={(e) => setForm({ ...form, ingredients: e.target.value })}
                      placeholder="Beef, Onions, Tomatoes"
                    />
                  </div>
                  <div>
                    <label className="field-label">Chef name</label>
                    <input
                      className="field"
                      value={form.chef_name}
                      onChange={(e) => setForm({ ...form, chef_name: e.target.value })}
                      placeholder="Chef Wanjiku"
                    />
                  </div>
                  <div>
                    <label className="field-label">Chef venue</label>
                    <input
                      className="field"
                      value={form.chef_venue}
                      onChange={(e) => setForm({ ...form, chef_venue: e.target.value })}
                      placeholder="Ngong Road Grill"
                    />
                  </div>
                  <div>
                    <label className="field-label">Rating</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      className="field"
                      value={form.rating}
                      onChange={(e) => setForm({ ...form, rating: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label">Chef bio</label>
                    <textarea
                      className="field"
                      rows={2}
                      value={form.chef_bio}
                      onChange={(e) => setForm({ ...form, chef_bio: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="field-label">Dish photo</label>
                    <ImageUploadBox
                      value={form.image_url}
                      onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
                      onBusyChange={setUploading}
                    />
                    <p className="mt-1.5 text-[11px] text-stone">
                      Click the box or drag a photo in. It uploads to Cloudinary and shows on the menu.
                    </p>
                  </div>
                  <label className="flex items-center gap-3 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={form.is_available}
                      onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                      className="h-5 w-5 accent-gold"
                    />
                    Available for ordering
                  </label>

                  <div className="flex justify-end gap-3 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      className="rounded-field px-6 py-3 text-sm font-semibold text-stone transition-colors duration-150 hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={saving || uploading}
                      className="flex items-center gap-2 rounded-field bg-ink px-7 py-3 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.98] disabled:opacity-60"
                    >
                      {(saving || uploading) && <Loader2 className="h-4 w-4 animate-spin" />}
                      {uploading ? "Uploading photo..." : editingId ? "Save changes" : "Add dish"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
