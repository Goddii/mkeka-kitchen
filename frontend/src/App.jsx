import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

import HomePage from "./pages/HomePage";
import ErrorBoundary from "./components/ErrorBoundary";
import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";

// Secondary routes are code-split so the home page ships less JavaScript.
const MenuPage = lazy(() => import("./pages/MenuPage"));
const PlanEventPage = lazy(() => import("./pages/PlanEventPage"));
const OrderSuccessPage = lazy(() => import("./pages/OrderSuccessPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const DriverSharePage = lazy(() => import("./pages/DriverSharePage"));

const HASH_SCROLL_DELAY_MS = 100;

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    // Wait a tick so lazily rendered sections exist before scrolling.
    const timer = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    }, HASH_SCROLL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}

function RouteFallback() {
  return <div className="min-h-[100dvh] bg-ivory" aria-busy="true" />;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <ErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/plan" element={<PlanEventPage />} />
            <Route path="/order-success/:id" element={<OrderSuccessPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/driver/share" element={<DriverSharePage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>

      {/* Global overlays */}
      <CartDrawer />
      <CheckoutModal />
    </>
  );
}
