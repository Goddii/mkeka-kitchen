import { motion } from "framer-motion";

export default function VerticalPagination({ count, activeIndex, onSelect }) {
  if (count < 2) return null;
  return (
    <div className="absolute left-0 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2.5 lg:flex">
      {Array.from({ length: count }).map((_, i) => {
        const active = i === activeIndex;
        return (
          <button
            key={i}
            onClick={() => onSelect(i)}
            aria-label={`Dish ${i + 1} of ${count}`}
            aria-current={active}
            className="flex h-5 w-5 items-center justify-center"
          >
            <motion.span
              animate={{
                height: active ? 22 : 6,
                opacity: active ? 1 : 0.35,
                backgroundColor: active ? "#1C1917" : "#A8A29E",
              }}
              transition={{ duration: 0.3, ease: [0.43, 0.13, 0.23, 0.96] }}
              className="w-[5px] rounded-full"
            />
          </button>
        );
      })}
    </div>
  );
}
