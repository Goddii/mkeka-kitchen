import { useCart as useCartContext } from "../context/CartContext";

/** Convenience hook: useCart() from anywhere in the tree. */
export const useCart = useCartContext;
