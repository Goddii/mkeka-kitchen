import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search, Star } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useDishes } from "../hooks/useDishes";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import { formatKES } from "../utils/format";
import BottomNav from "../components/BottomNav";
import TopBar from "../components/TopBar";

const CATEGORIES = [
  { key: "", label: "All" },
  { key: "main", label: "Mains" },
  { key: "snack", label: "Snacks" },
  { key: "drink", label: "Drinks" },
];

export default function MenuPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const searchParam = params.get("search") || "";
  const [search, setSearch] = useState(searchParam);
  const { dishes, loading } = useDishes({ category: category || undefined, search: searchParam || undefined });
  const { addItem, setDrawerOpen } = useCart();
  const { toast } = useToast();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dishes;
    return dishes.filter((d) =>
      [d.name, d.subtitle, d.description, d.chef_name]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [dishes, search]);

  const pickCategory = (key) => {
    const next = new URLSearchParams(params);
    if (key) next.set("category", key);
    else next.delete("category");
    setParams(next, { replace: true });
  };

  const add = (dish) => {
    addItem(dish, 1);
    toast(`${dish.name} added to your order`);
  };

  return (
    <div className="relative min-h-[100dvh] pb-40">
      <TopBar />
      <div className="kitchen-bg fixed inset-0 -z-20" aria-hidden="true" />

      <header className="mx-auto max-w-6xl px-5 pt-28">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          From the jiko, with love
        </p>
        <h1 className="mt-2 font-serif text-5xl font-medium tracking-tight text-ink md:text-6xl">
          The <span className="italic text-gold">M'Keka</span> Menu
        </h1>
        <p className="mt-3 max-w-md text-sm text-stone">
          Catering portions, fresh from the jiko. Every dish feeds one hungry guest.
        </p>

        {/* Search + categories */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
            <input
              className="field !pl-10"
              placeholder="Search dishes, chefs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => pickCategory(c.key)}
                className={`rounded-pill px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
                  category === c.key
                    ? "bg-ink text-ivory"
                    : "text-stone hover:text-ink"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Grid */}
      <section className="mx-auto mt-8 grid max-w-6xl grid-cols-1 gap-5 px-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && (
          <div className="col-span-full py-16 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cream border-t-gold" />
            <p className="mt-4 text-sm text-mist">Loading the menu...</p>
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="col-span-full rounded-card border border-dashed border-black/10 p-12 text-center">
            <p className="text-lg font-bold">Hakuna dish — nothing found.</p>
            <p className="mt-1 text-sm text-mist">Try a different search or category.</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {filtered.map((dish, i) => (
            <motion.article
              key={dish.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
              className="group card overflow-hidden transition-shadow duration-300 hover:shadow-card-hover"
            >
              <div className="relative h-44 overflow-hidden bg-cream">
                <img
                  src={dish.image_url}
                  alt={dish.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold tracking-tight text-ink">{dish.name}</h2>
                    <p className="mt-0.5 text-xs text-mist">{dish.subtitle}</p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 rounded-pill bg-cream px-2.5 py-1 text-[11px] font-bold text-ink">
                    <Star className="h-3 w-3 fill-gold text-gold" />
                    {dish.rating.toFixed(1)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-base font-bold tracking-tight text-gold">
                    {formatKES(dish.price)}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => add(dish)}
                    className="flex items-center gap-1 rounded-pill bg-ink px-3.5 py-1.5 text-[11px] font-bold text-ivory transition hover:bg-ink/85"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </motion.button>
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-stone">
                  {dish.description}
                </p>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </section>

      <BottomNav className="fixed inset-x-0 bottom-6" />
    </div>
  );
}
