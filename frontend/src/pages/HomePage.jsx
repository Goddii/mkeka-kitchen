import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useDishes } from "../hooks/useDishes";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import BackgroundLayers from "../components/BackgroundLayers";
import ForegroundIsland from "../components/ForegroundIsland";
import TopBar from "../components/TopBar";
import HeroSection from "../components/HeroSection";
import InfoCard from "../components/InfoCard";
import DishCarousel from "../components/DishCarousel";
import VerticalPagination from "../components/VerticalPagination";
import BottomNav from "../components/BottomNav";

const AUTO_ROTATE_MS = 7000;

export default function HomePage() {
  const { dishes: allDishes, loading } = useDishes();
  const dishes = allDishes.filter((d) => d.rank > 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { addItem, setDrawerOpen } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    setActiveIndex(0);
  }, [dishes.length]);

  useEffect(() => {
    if (paused || dishes.length < 2) return;
    const timer = setTimeout(() => {
      setActiveIndex((i) => (i + 1) % dishes.length);
    }, AUTO_ROTATE_MS);
    return () => clearTimeout(timer);
  }, [paused, dishes.length, activeIndex]);

  const handleSelect = useCallback((index) => setActiveIndex(index), []);

  const dish = dishes[activeIndex];

  const handleOrder = useCallback(() => {
    if (!dish) return;
    addItem(dish, 1);
    toast(`${dish.name} added to your order`);
    setDrawerOpen(true);
  }, [dish, addItem, toast, setDrawerOpen]);

  return (
    <div className="relative min-h-[100dvh]">
      <BackgroundLayers />

      <main
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative z-10 min-h-[100dvh] pb-44 lg:h-[100dvh] lg:pb-0"
      >
        <div className="mx-auto flex h-full max-w-7xl flex-col items-center px-5 pt-20 lg:relative lg:flex-row lg:items-start lg:gap-8 lg:px-8 lg:pt-0">
          {/* Top-right controls */}
          <TopBar quiet />

          {/* Left vertical pagination — desktop only */}
          <VerticalPagination
            count={dishes.length}
            activeIndex={activeIndex}
            onSelect={handleSelect}
          />

          {/* Food artwork + editorial title */}
          <HeroSection dish={dish} onOrder={handleOrder} />

          {/* Info card — right side on desktop */}
          <div className="mt-8 w-full lg:mt-24 lg:w-80 lg:shrink-0">
            <AnimatePresence mode="wait">
              <InfoCard key={dish?.id} dish={dish} />
            </AnimatePresence>
          </div>

          {/* Bottom dish selector */}
          {loading ? (
            <div className="fixed bottom-28 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 text-sm text-mist">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-cream border-t-gold" />
              Loading the jiko...
            </div>
          ) : (
            <DishCarousel
              dishes={dishes}
              activeIndex={activeIndex}
              onSelect={handleSelect}
              className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[92px] lg:absolute lg:bottom-16 lg:left-1/2 lg:-translate-x-1/2"
            />
          )}

          {/* Bottom nav — quiet utility bar */}
          <BottomNav className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-6 lg:absolute lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2" />
        </div>
      </main>

      {/* Foreground island — overlaps info card and carousel for depth */}
      <ForegroundIsland />

      {/* Page load fade-in */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="pointer-events-none fixed inset-0 z-30"
        aria-hidden="true"
      />
    </div>
  );
}
