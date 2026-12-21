import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarHeart, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { splitName } from "../utils/format";

const EASE = [0.43, 0.13, 0.23, 0.96];

/* Dish floats in like a plate placed on the wall (inspiration: mkekainsp.mp4). */
const plateVariants = {
  initial: { y: -64, opacity: 0, rotate: -9, scale: 0.84 },
  animate: { y: 0, opacity: 1, rotate: 0, scale: 1 },
  exit: { y: 56, opacity: 0, rotate: 7, scale: 0.88 },
};

const textAnim = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay: 0.06 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease: EASE } },
};

export default function HeroSection({ dish, onOrder }) {
  if (!dish) return null;

  const [a, b] = splitName(dish.name);
  const lineOne = a || b || dish.name;
  const lineTwo = a && b ? b : "";
  const accent = dish.accent_color || "#B8960E";

  return (
    <section className="relative z-10 flex w-full flex-1 flex-col items-center gap-8 pt-14 lg:flex-row lg:items-center lg:gap-10 lg:pt-24 xl:gap-12">
      {/* Floating dish plate with a soft accent glow on the wall */}
      <div className="relative shrink-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={dish.id}
            variants={plateVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
              style={{ backgroundColor: accent }}
            />
            <div className="relative h-[232px] w-[232px] sm:h-[280px] sm:w-[280px] lg:h-[290px] lg:w-[290px] xl:h-[400px] xl:w-[400px]">
              <img
                src={dish.image_url}
                alt={dish.name}
                fetchpriority="high"
                className="relative z-10 h-full w-full rounded-full object-cover shadow-[0_36px_60px_-18px_rgba(28,25,23,0.45)] ring-[6px] ring-white/40"
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Fixed brand line + rotating dish name + actions */}
      <div className="max-w-xl text-center lg:flex-1 lg:text-left">
        <h1 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
          Kenyan catering in Nairobi
        </h1>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={dish.id} variants={textAnim} initial="initial" animate="animate" exit="exit">
            <p className="mt-5 text-sm font-medium text-stone">#{dish.rank} most loved dish</p>
            <h2 className="mt-1 text-[42px] tracking-tight sm:text-[54px] lg:text-[44px] xl:text-[clamp(3.5rem,5.4vw,5.75rem)]">
              <span className="hero-name-thin block uppercase text-ink">{lineOne}</span>
              {lineTwo && <span className="hero-name-black block uppercase text-ink">{lineTwo}</span>}
            </h2>
          </motion.div>
        </AnimatePresence>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start">
          <Link to="/plan" className="btn-primary group !px-7 !py-3.5">
            <CalendarHeart className="h-[18px] w-[18px] transition group-hover:-rotate-6" />
            Plan my event
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
          <button
            onClick={onOrder}
            className="group inline-flex items-center gap-2 py-1 text-sm font-semibold text-ink underline-offset-4 transition hover:underline"
          >
            <Package className="h-[18px] w-[18px] transition group-hover:-rotate-6" />
            Order food
          </button>
        </div>

        <p className="mt-5 text-sm text-stone">
          Packages from <strong className="font-semibold text-ink">KES 950 per guest</strong> · Nairobi &amp;
          nearby
        </p>
      </div>
    </section>
  );
}
