import { AnimatePresence, motion } from "framer-motion";
import { Package } from "lucide-react";
import { splitName } from "../utils/format";

const EASE = [0.43, 0.13, 0.23, 0.96];

const plateVariants = {
  initial: { x: 80, opacity: 0, rotate: 6, scale: 0.92 },
  animate: { x: 0, opacity: 1, rotate: 0, scale: 1 },
  exit: { x: -80, opacity: 0, rotate: -6, scale: 0.92 },
};

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease: EASE } },
};
const line = {
  hidden: { y: 18, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.45, ease: EASE } },
};

export default function HeroSection({ dish, onOrder }) {
  if (!dish) return null;

  const [a, b] = splitName(dish.name);
  const lineOne = a || b || dish.name;
  const lineTwo = a && b ? b : "";

  return (
    <AnimatePresence mode="wait">
      <motion.section
        key={dish.id}
        className="relative z-10 flex w-full flex-1 flex-col items-center gap-8 pt-16 lg:flex-row lg:items-start lg:gap-12 lg:pt-24"
      >
        {/* Dish plate */}
        <motion.div
          key={`plate-${dish.id}`}
          variants={plateVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.5, ease: EASE }}
          className="shrink-0"
        >
          <div className="relative h-[220px] w-[220px] sm:h-[280px] sm:w-[280px] lg:h-[340px] lg:w-[340px]">
            <img
              src={dish.image_url}
              alt={dish.name}
              className="relative z-10 h-full w-full rounded-full object-cover shadow-lg"
            />
          </div>
        </motion.div>

        {/* Editorial title + action */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          key={`text-${dish.id}`}
          className="max-w-lg text-center lg:flex-1 lg:text-left"
        >
          <motion.p
            variants={line}
            className="mb-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-stone lg:mb-6"
          >
            #{dish.rank} Most loved dish
          </motion.p>

          <h1 className="text-[40px] leading-[0.95] tracking-tight sm:text-[50px] lg:text-[64px]">
            <motion.span
              variants={line}
              className="hero-name-serif block text-[0.68em] uppercase text-ink/70"
            >
              {lineOne}
            </motion.span>
            {lineTwo && (
              <motion.span
                variants={line}
                className="hero-name-black mt-1 block uppercase text-ink"
              >
                {lineTwo}
              </motion.span>
            )}
          </h1>

          <motion.div
            variants={line}
            className="mt-8 flex flex-wrap items-center justify-center gap-6 lg:justify-start"
          >
            <button
              onClick={onOrder}
              className="group flex items-center gap-2 py-1 text-sm font-semibold text-ink transition hover:opacity-60"
            >
              <Package className="h-[18px] w-[18px] transition group-hover:-rotate-6" />
              Order food
            </button>
          </motion.div>
        </motion.div>
      </motion.section>
    </AnimatePresence>
  );
}
