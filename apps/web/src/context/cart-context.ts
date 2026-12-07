import { createContext } from "react";
import type { OrderItemInput } from "@orders/shared";

export type CartItem = OrderItemInput;

export interface CartContextValue {
  items: CartItem[];
  totalItemCount: number;
  getItemQuantity: (productId: string) => number;
  addItem: (productId: string, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);
