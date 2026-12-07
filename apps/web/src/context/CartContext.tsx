import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CART_STORAGE_KEY,
  isCartItems,
  readStorage,
  removeStorage,
  writeStorage,
} from "../utils/storage";
import { CartContext, type CartItem } from "./cart-context";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(CART_STORAGE_KEY, [], isCartItems),
  );

  useEffect(() => {
    if (items.length > 0) {
      writeStorage(CART_STORAGE_KEY, items);
    } else {
      removeStorage(CART_STORAGE_KEY);
    }
  }, [items]);

  const value = useMemo(() => {
    const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    const getItemQuantity = (productId: string) =>
      items.find((item) => item.productId === productId)?.quantity ?? 0;

    const addItem = (productId: string, quantity = 1) => {
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return;
      }

      setItems((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        if (existing) {
          return prev.map((item) =>
            item.productId === productId
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }

        return [...prev, { productId, quantity }];
      });
    };

    const updateQuantity = (productId: string, quantity: number) => {
      if (!Number.isInteger(quantity)) {
        return;
      }

      if (quantity <= 0) {
        setItems((prev) => prev.filter((item) => item.productId !== productId));
        return;
      }

      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, quantity } : item,
        ),
      );
    };

    const removeItem = (productId: string) => {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
    };

    const clearCart = () => {
      setItems([]);
    };

    return {
      items,
      totalItemCount,
      getItemQuantity,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
