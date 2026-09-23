import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Heart, Star } from "lucide-react";
import { api } from "../api/client";
import { useToast } from "./Toast";

const EASE = [0.43, 0.13, 0.23, 0.96];

const tabAnim = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
};

export default function InfoCard({ dish }) {
  const [tab, setTab] = useState("overview");
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const { toast } = useToast();

  if (!dish) return null;

  const likeCount = dish.likes + (liked ? 1 : 0);

  const handleLike = () => {
    setLiked((v) => !v);
    api.post(`/dishes/${dish.id}/like`).catch(() => {});
    if (!liked) toast("Asante! Like recorded.");
  };

  return (
    <motion.aside
      key={`card-${dish.id}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.35, ease: EASE, delay: 0.18 }}
      className="card w-full"
    >
      {/* Tabs */}
      <div className="flex gap-6 border-b border-black/5 px-6 pt-5">
        {["overview", "ingredients"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative pb-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition ${
              tab === t ? "text-ink" : "text-mist hover:text-ink"
            }`}
          >
            {t}
            {tab === t && (
              <motion.span
                layoutId="info-tab"
                className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-gold"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="min-h-[220px] px-6 pb-5 pt-5">
        <AnimatePresence mode="wait">
          {tab === "overview" ? (
            <motion.div key="overview" {...tabAnim} transition={{ duration: 0.25 }}>
              {/* Rating — single consistent treatment */}
              <span className="inline-flex flex-col items-center rounded-card bg-cream px-4 pb-2 pt-3">
                <span className="text-4xl font-bold leading-none tracking-tight">
                  {dish.rating.toFixed(1)}
                </span>
                <Star className="mt-1 h-3.5 w-3.5 text-gold" fill="currentColor" />
              </span>

              {/* Chef */}
              <p className="mt-5 text-lg font-bold tracking-tight">
                {dish.chef_name}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mist">
                {dish.chef_venue}
              </p>
              <p className="mt-3 text-base leading-relaxed text-stone">
                {dish.description}
              </p>
            </motion.div>
          ) : (
            <motion.div key="ingredients" {...tabAnim} transition={{ duration: 0.25 }}>
              <ul className="space-y-2.5">
                {dish.ingredients.map((ing) => (
                  <li key={ing} className="flex items-center gap-3 text-sm text-stone">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold/50" />
                    {ing}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11px] italic text-mist">
                Catering portions: each plate feeds 1 hungry guest.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer — quiet editorial */}
      <div className="flex items-center justify-between border-t border-black/5 px-6 py-3.5">
        <button
          onClick={handleLike}
          className={`flex items-center gap-2 text-sm font-semibold transition hover:opacity-70 ${
            liked ? "text-gold" : "text-stone"
          }`}
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
          {likeCount.toLocaleString()}
        </button>
        <button
          onClick={() => setSaved((v) => !v)}
          aria-label="Save dish"
          aria-pressed={saved}
          className={`flex h-8 w-8 items-center justify-center rounded-full transition hover:opacity-70 ${
            saved ? "text-ink" : "text-mist"
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>
    </motion.aside>
  );
}
