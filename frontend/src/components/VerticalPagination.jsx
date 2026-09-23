import { motion } from "framer-motion";

export default function VerticalPagination({ count, activeIndex, onSelect }) {
  if (count < 2) return null;
  return (
    <div className="absolute left-0 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex">
      {Array.from({ length: count }).map((_, i) => {
        const active = i === activeIndex;
        return (
          <button
            key={i}
            onClick={() => onSelect(i)}
            aria-label={`Dish ${i + 1} of ${count}`}
            aria-current={active}
            className="group relative flex h-6 w-6 items-center justify-center"
          >
            <motion.span
              animate={{
                scaleX: active ? 1 : 0.5,
                scaleY: active ? 1 : 0.14,
                opacity: active ? 1 : 0.3,
                backgroundColor: active ? "#B8960E" : "#A8A29E",
              }}
              transition={{ duration: 0.3, ease: [0.43, 0.13, 0.23, 0.96] }}
              className="h-[32px] w-[8px] rounded-full"
            />
          </button>
        );
      })}
    </div>
  );
}
