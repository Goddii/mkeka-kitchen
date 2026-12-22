import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useDishes } from "../hooks/useDishes";
import { useCart } from "../context/CartContext";
import { useToast } from "../components/Toast";
import BackgroundLayers from "../components/BackgroundLayers";
import LandingSections from "../components/landing/LandingSections";
import TopBar from "../components/TopBar";
import HeroSection from "../components/HeroSection";
import InfoCard from "../components/InfoCard";
import DishCarousel from "../components/DishCarousel";
import VerticalPagination from "../components/VerticalPagination";
import BottomNav from "../components/BottomNav";

const AUTO_ROTATE_MS = 7000;
const REDUCED_MOTION =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    if (paused || dishes.length < 2 || REDUCED_MOTION) return;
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
    <div className="relative">
      <BackgroundLayers />

      <main
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        aria-label="Mkeka Kitchen — featured dishes"
        className="relative z-10 min-h-[100dvh] max-lg:pb-12 lg:h-[100dvh] lg:min-h-[640px]"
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
              className="relative mt-10 w-full max-w-md lg:absolute lg:bottom-20 lg:left-1/2 lg:mt-0 lg:w-auto lg:max-w-none lg:-translate-x-1/2"
            />
          )}

          {/* Bottom nav — quiet utility bar */}
          <BottomNav className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-4 lg:absolute lg:bottom-5 lg:left-1/2 lg:-translate-x-1/2" />
        </div>
      </main>

      <LandingSections />
    </div>
  );
}
