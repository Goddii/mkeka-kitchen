import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  ChefHat,
  Inbox,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  TrendingUp,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api, apiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { formatKES } from "../utils/format";
import { BRAND_GOLD, IS_DEMO } from "../constants";
import CateringStats from "./admin/CateringStats";
import EventsTab from "./admin/EventsTab";
import LeadsTab from "./admin/LeadsTab";

const STATUSES = ["pending", "paid", "preparing", "delivered"];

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

export default function AdminPanel() {
  const { isAuthed, isAdmin, user, login } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // ---- Admin login (inline gate) ---------------------------------------
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, dishesRes, ordersRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/dishes"),
        api.get("/admin/orders", { params: statusFilter ? { status: statusFilter } : {} }),
      ]);
      setStats(statsRes.data);
      setDishes(dishesRes.data.dishes);
      setOrders(ordersRes.data.orders);
    } catch (err) {
      toast(apiError(err, "Failed to load admin data."), "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    if (isAuthed && isAdmin) load();
  }, [isAuthed, isAdmin, load]);

  const doLogin = async (e) => {
    e.preventDefault();
    setLoginBusy(true);
    try {
      await login(loginPhone, loginPassword);
      toast("Karibu tena, Admin! 👑");
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setLoginBusy(false);
    }
  };

  // ---- Dish CRUD ---------------------------------------------------------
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
        // The M'Keka system has exactly one accent — normalize on save.
        accent_color: BRAND_GOLD,
        price: Number(form.price) || 0,
        rating: Number(form.rating) || 4.5,
        rank: Number(form.rank) || 0,
        likes: Number(form.likes) || 0,
      };
      if (editingId) {
        await api.put(`/admin/dishes/${editingId}`, payload);
        toast("Dish updated! ✏️");
      } else {
        await api.post("/admin/dishes", payload);
        toast("Dish added! 🍽️");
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
      toast("Demo data restored! 🎉");
      load();
    } catch (err) {
      toast(apiError(err), "error");
    } finally {
      setSeeding(false);
    }
  };

  // ---- Order status -------------------------------------------------------
  const updateStatus = async (order, status) => {
    try {
      await api.put(`/admin/orders/${order.id}`, { status });
      toast(`Order #${order.id} → ${status}`);
      load();
    } catch (err) {
      toast(apiError(err), "error");
    }
  };

  const statCards = useMemo(() => {
    if (!stats) return [];
    return [
      { label: "Total orders", value: stats.total_orders, icon: ClipboardList, tint: BRAND_GOLD },
      { label: "Revenue", value: formatKES(stats.revenue), icon: Banknote, tint: BRAND_GOLD },
      { label: "Pending", value: stats.by_status.pending, icon: TrendingUp, tint: BRAND_GOLD },
      { label: "Dishes on menu", value: stats.dishes_count, icon: UtensilsCrossed, tint: BRAND_GOLD },
    ];
  }, [stats]);

  // ---- Gates ----------------------------------------------------------------
  if (!isAuthed) {
    return (
      <div className="relative flex min-h-[100dvh] items-center justify-center px-5">
        <div className="kitchen-bg fixed inset-0 -z-20" aria-hidden="true" />
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={doLogin}
          className="card w-full max-w-sm p-7"
        >
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-8 w-8 text-gold" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">Admin login</h1>
              <p className="text-xs text-mist">Mkeka Kitchen management</p>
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
              className="flex w-full items-center justify-center gap-2 rounded-card bg-ink py-3.5 text-sm font-bold text-ivory transition hover:bg-ink/85 disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Enter admin panel
            </button>
            {IS_DEMO && (
              <p className="text-center text-[11px] text-mist">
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
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <ShieldAlert className="h-12 w-12 text-danger" />
        <h1 className="mt-4 text-2xl font-black">Access denied</h1>
        <p className="mt-2 text-sm text-mist">
          This area is for Mkeka Kitchen admins only, {user?.name}.
        </p>
        <Link to="/" className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-black text-white">
          Back home
        </Link>
      </div>
    );
  }

  // ---- Main admin UI ---------------------------------------------------------
  const tabs = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "leads", label: "Leads", icon: Inbox },
    { key: "events", label: "Events", icon: CalendarDays },
    { key: "dishes", label: "Dishes", icon: UtensilsCrossed },
    { key: "orders", label: "Orders", icon: Package },
  ];

  return (
    <div className="relative min-h-[100dvh] pb-16">
      <div className="kitchen-bg fixed inset-0 -z-20" aria-hidden="true" />

      <div className="mx-auto max-w-6xl px-5 pt-24">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/" className="text-xs font-bold text-mist hover:text-ink">← Back to site</Link>
            <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-black tracking-tight">
              <ChefHat className="h-7 w-7 text-gold" /> Admin Panel
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 rounded-pill px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] transition ${
                  tab === t.key ? "bg-ink text-ivory" : "text-stone hover:text-ink"
                }`}
              >
                <t.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ---------------- Dashboard ---------------- */}
        {tab === "leads" && <LeadsTab />}
        {tab === "events" && <EventsTab />}

        {tab === "dashboard" && (
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.1em] text-mist">Catering</h2>
            <CateringStats onOpenTab={setTab} />
            <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-[0.1em] text-mist">Platter orders</h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {statCards.map((card) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card p-5"
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-card"
                    style={{ background: `${card.tint}15`, color: card.tint }}
                  >
                    <card.icon className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-2xl font-bold tracking-tight">{card.value}</p>
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-mist">{card.label}</p>
                </motion.div>
              ))}
            </div>
            <div className="card mt-4 p-5">
              <h2 className="text-sm font-bold uppercase tracking-[0.1em] text-mist">Orders by status</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setStatusFilter(s);
                      setTab("orders");
                    }}
                    className="card !rounded-card px-4 py-2.5 text-left transition hover:bg-black/[0.03]"
                  >
                    <span className="block text-lg font-bold capitalize">{stats?.by_status?.[s] ?? 0}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-mist">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- Dishes ---------------- */}
        {tab === "dishes" && (
          <div className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-mist">{dishes.length} dishes on the menu</p>
              <div className="flex gap-2">
                <button
                  onClick={reseed}
                  disabled={seeding}
                  className="flex items-center gap-2 rounded-pill px-4 py-2.5 text-xs font-bold text-stone transition hover:text-ink disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${seeding ? "animate-spin" : ""}`} />
                  Reset demo data
                </button>
                <button
                  onClick={() => openForm(null)}
                  className="flex items-center gap-2 rounded-pill bg-ink px-5 py-2.5 text-xs font-bold text-ivory transition hover:bg-ink/85"
                >
                  <Plus className="h-4 w-4" /> Add dish
                </button>
              </div>
            </div>

            <div className="card mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-black/5 text-[10px] font-bold uppercase tracking-[0.1em] text-mist">
                    <th className="p-4">Dish</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Rating</th>
                    <th className="p-4">Rank</th>
                    <th className="p-4">Available</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {dishes.map((d) => (
                    <tr key={d.id} className="border-b border-black/5 transition hover:bg-black/5">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img src={d.image_url} alt={d.name} loading="lazy" className="h-10 w-10 rounded-field object-cover" />
                          <div>
                            <p className="font-bold">{d.name}</p>
                            <p className="text-xs text-mist">{d.chef_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 capitalize text-mist">{d.category}</td>
                      <td className="p-4 font-bold">{formatKES(d.price)}</td>
                      <td className="p-4 text-ink/80">{d.rating.toFixed(1)}</td>
                      <td className="p-4 text-ink/80">{d.rank || "—"}</td>
                      <td className="p-4">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${d.is_available ? "bg-gold/15 text-gold" : "bg-danger/10 text-danger"}`}>
                          {d.is_available ? "Yes" : "No"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openForm(d)} className="flex h-8 w-8 items-center justify-center rounded-field bg-black/5 transition hover:bg-black/10" aria-label={`Edit ${d.name}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deleteDish(d)} className="flex h-8 w-8 items-center justify-center rounded-field bg-danger/10 text-danger transition hover:bg-danger hover:text-white" aria-label={`Delete ${d.name}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ---------------- Orders ---------------- */}
        {tab === "orders" && (
          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setStatusFilter("")}
                className={`rounded-pill px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] transition ${!statusFilter ? "bg-ink text-ivory" : "text-stone hover:text-ink"}`}
              >
                All
              </button>
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s === statusFilter ? "" : s)}
                  className={`rounded-pill px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] transition ${statusFilter === s ? "bg-ink text-ivory" : "text-stone hover:text-ink"}`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="card mt-4 overflow-x-auto">
              {orders.length === 0 ? (
                <p className="p-10 text-center text-sm text-mist">No orders yet — the jiko waits.</p>
              ) : (
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/5 text-[10px] font-bold uppercase tracking-[0.1em] text-mist">
                      <th className="p-4">#</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Items</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-b border-black/5 transition hover:bg-black/5">
                        <td className="p-4 font-black">#{o.id}</td>
                        <td className="p-4">
                          <p className="font-bold">{o.guest_name || "Guest"}</p>
                          <p className="text-xs text-mist">{o.guest_phone || "—"}</p>
                        </td>
                        <td className="p-4 text-ink/80">
                          {(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(", ") || "—"}
                        </td>
                        <td className="p-4 font-bold text-gold">{formatKES(o.total_amount)}</td>
                        <td className="p-4 text-mist">
                          {o.created_at ? new Date(o.created_at).toLocaleDateString("en-KE", { day: "numeric", month: "short" }) : "—"}
                        </td>
                        <td className="p-4">
                          <select
                            value={o.status}
                            onChange={(e) => updateStatus(o, e.target.value)}
                            className="rounded-card border border-stone-200 bg-ivory px-3 py-2 text-xs font-bold capitalize text-ink"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s} className="bg-ivory text-ink">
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
      </div>

      {/* ---------------- Dish form modal ---------------- */}
      <AnimatePresence>
        {formOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFormOpen(false)}
                className="fixed inset-0 z-[80] bg-ink/40 backdrop-blur-sm"
            />
            <div className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-5">
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.98 }}
                className="pointer-events-auto max-h-full w-full max-w-2xl overflow-y-auto rounded-card bg-ivory shadow-float"
                role="dialog"
                aria-modal="true"
                aria-label={editingId ? "Edit dish" : "Add dish"}
              >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/5 bg-ivory p-5">
                <h2 className="text-lg font-bold tracking-tight">
                  {editingId ? "Edit dish" : "Add dish"}
                </h2>
                <button onClick={() => setFormOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-field bg-black/5 hover:bg-black/10" aria-label="Close form">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={saveDish} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="field-label">Name *</label>
                  <input required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Nyama Choma" />
                </div>
                <div>
                  <label className="field-label">Subtitle</label>
                  <input className="field" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="With Kachumbari" />
                </div>
                <div>
                  <label className="field-label">Price (KES) *</label>
                  <input required type="number" min="0" className="field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="850" />
                </div>
                <div>
                  <label className="field-label">Category</label>
                  <select className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="main" className="bg-ivory text-ink">main</option>
                    <option value="snack" className="bg-ivory text-ink">snack</option>
                    <option value="drink" className="bg-ivory text-ink">drink</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Rank (0 = unranked)</label>
                  <input type="number" min="0" className="field" value={form.rank} onChange={(e) => setForm({ ...form, rank: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">Description</label>
                  <textarea className="field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">Ingredients (comma separated)</label>
                  <input className="field" value={form.ingredients} onChange={(e) => setForm({ ...form, ingredients: e.target.value })} placeholder="Beef, Onions, Tomatoes" />
                </div>
                <div>
                  <label className="field-label">Chef name</label>
                  <input className="field" value={form.chef_name} onChange={(e) => setForm({ ...form, chef_name: e.target.value })} placeholder="Chef Wanjiku" />
                </div>
                <div>
                  <label className="field-label">Chef venue</label>
                  <input className="field" value={form.chef_venue} onChange={(e) => setForm({ ...form, chef_venue: e.target.value })} placeholder="Ngong Road Grill" />
                </div>
                <div>
                  <label className="field-label">Rating</label>
                  <input type="number" step="0.1" min="0" max="5" className="field" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">Chef bio</label>
                  <textarea className="field" rows={2} value={form.chef_bio} onChange={(e) => setForm({ ...form, chef_bio: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">Image URL</label>
                  <div className="flex items-center gap-3">
                    <input className="field flex-1" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="/dishes/nyama-choma.jpg or https://..." />
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-field border border-stone-200 bg-cream">
                      {form.image_url ? (
                        <img
                          src={form.image_url}
                          alt="Dish preview"
                          className="h-full w-full object-cover"
                          onError={(e) => (e.currentTarget.style.opacity = "0.2")}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] text-mist">
                          img
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-mist">
                    Paste a URL (e.g. /dishes/nyama-choma.jpg) or a hosted image — live preview on the right.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label">Accent color</label>
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 shrink-0 rounded-full ring-2 ring-gold ring-offset-2 ring-offset-ivory" style={{ background: BRAND_GOLD }} />
                    <p className="text-xs text-stone">M'Keka brand gold — the site's single accent. Applied automatically.</p>
                  </div>
                </div>
                <label className="flex items-center gap-3 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                    className="h-5 w-5 accent-gold"
                  />
                  Available for ordering
                </label>

                <div className="flex justify-end gap-3 sm:col-span-2">
                  <button type="button" onClick={() => setFormOpen(false)} className="rounded-card px-6 py-3 text-sm font-bold text-stone transition hover:text-ink">
                    Cancel
                  </button>
                  <button disabled={saving} className="flex items-center gap-2 rounded-card bg-ink px-7 py-3 text-sm font-bold text-ivory transition hover:bg-ink/85 disabled:opacity-60">
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingId ? "Save changes" : "Add dish"}
                  </button>
                </div>
              </form>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {loading && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-bold text-ivory shadow-float">
          <Loader2 className="h-4 w-4 animate-spin" /> Syncing...
        </div>
      )}
    </div>
  );
}
