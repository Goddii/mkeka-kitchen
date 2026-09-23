import { forwardRef, memo, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { splitName } from "../utils/format";

const EASE = [0.43, 0.13, 0.23, 0.96];

const windowSize = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches ? 3 : 5;

const CarouselItem = memo(
  forwardRef(function CarouselItem({ dish, active, onSelect }, ref) {
    const [lineOne, lineTwo] = splitName(dish.name);
    const name = lineOne || lineTwo || dish.name;
    const sub = lineOne ? lineTwo : "";

    if (active) {
      return (
        <motion.button
          layout
          onClick={() => onSelect(dish.id)}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.35, ease: EASE }}
          aria-label={dish.name}
          aria-current="true"
          ref={ref}
          className="z-10 shrink-0 cursor-pointer"
        >
          <div className="flex w-[96px] flex-col items-start gap-1.5 rounded-card bg-ivory p-2 shadow-card sm:w-[104px]">
            <img
              src={dish.image_url}
              alt=""
              loading="lazy"
              className="h-14 w-full rounded-field object-cover sm:h-16"
            />
            <p className="w-full text-left text-[10px] font-bold leading-snug tracking-tight sm:text-xs">
              <span className="block">{name}</span>
              {sub && <span className="block text-mist">{sub}</span>}
            </p>
          </div>
        </motion.button>
      );
    }

    return (
      <motion.button
        layout
        onClick={() => onSelect(dish.id)}
        whileTap={{ scale: 0.94 }}
        whileHover={{ scale: 1.03 }}
        transition={{ duration: 0.35, ease: EASE }}
        aria-label={dish.name}
        ref={ref}
        className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5 transition-opacity hover:opacity-90"
      >
        <img
          src={dish.image_url}
          alt=""
          loading="lazy"
          className="h-11 w-11 rounded-full object-cover opacity-70 sm:h-12 sm:w-12"
        />
        <p className="max-w-[68px] text-center text-[9px] font-semibold leading-tight text-stone sm:text-[10px]">
          <span className="block">{name}</span>
          {sub && <span className="block">{sub}</span>}
        </p>
      </motion.button>
    );
  })
);

export default function DishCarousel({ dishes, activeIndex, onSelect, className = "" }) {
  const handleSelect = useCallback(
    (dishId) => {
      const index = dishes.findIndex((d) => d.id === dishId);
      if (index !== -1) onSelect(index);
    },
    [dishes, onSelect]
  );

  const step = useCallback(
    (dir) => {
      const next = Math.max(0, Math.min(dishes.length - 1, activeIndex + dir));
      if (next !== activeIndex) onSelect(next);
    },
    [dishes.length, activeIndex, onSelect]
  );

  if (!dishes.length) return null;

  const WINDOW = windowSize();
  const HALF = Math.floor(WINDOW / 2);
  const start = Math.min(Math.max(0, activeIndex - HALF), Math.max(0, dishes.length - WINDOW));
  const end = Math.min(dishes.length, start + WINDOW);
  const visible = dishes.slice(start, end);
  const activePos = activeIndex - start;
  const leftPad = Math.max(0, HALF - activePos);
  const rightPad = Math.max(0, HALF - (visible.length - 1 - activePos));

  return (
    <div className={`${className}`}>
      <button
        onClick={() => step(-1)}
        aria-label="Previous dishes"
        className="absolute left-0 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-mist transition hover:text-ink lg:flex"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={() => step(1)}
        aria-label="Next dishes"
        className="absolute right-0 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-mist transition hover:text-ink lg:flex"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="flex items-center justify-center gap-3 overflow-hidden px-6 pb-2 pt-3 sm:gap-4 lg:gap-5 lg:px-8 lg:pb-0 lg:pt-0">
        {Array.from({ length: leftPad }).map((_, i) => (
          <div key={`pad-l-${i}`} className="hidden w-[50px] shrink-0 sm:block" aria-hidden="true" />
        ))}
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((dish) => (
            <CarouselItem
              key={dish.id}
              dish={dish}
              active={dish.id === dishes[activeIndex]?.id}
              onSelect={handleSelect}
            />
          ))}
        </AnimatePresence>
        {Array.from({ length: rightPad }).map((_, i) => (
          <div key={`pad-r-${i}`} className="hidden w-[50px] shrink-0 sm:block" aria-hidden="true" />
        ))}
      </div>
    </div>
  );
}
