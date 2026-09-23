import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DELIVERY_FEE } from "../constants";

const CartContext = createContext(null);

function readCart() {
  try {
    return JSON.parse(localStorage.getItem("mkeka_cart") || "[]");
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("mkeka_cart", JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((dish, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.dish_id === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.dish_id === dish.id ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [
        ...prev,
        {
          dish_id: dish.id,
          name: dish.name,
          price: dish.price,
          image_url: dish.image_url,
          accent_color: dish.accent_color,
          qty,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((dishId, delta) => {
    setItems((prev) =>
      prev
        .map((i) => (i.dish_id === dishId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeItem = useCallback((dishId) => {
    setItems((prev) => prev.filter((i) => i.dish_id !== dishId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.qty, 0),
    [items]
  );
  const total = subtotal + DELIVERY_FEE;

  const count = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        subtotal,
        total,
        deliveryFee: DELIVERY_FEE,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        drawerOpen,
        setDrawerOpen,
        checkoutOpen,
        setCheckoutOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
