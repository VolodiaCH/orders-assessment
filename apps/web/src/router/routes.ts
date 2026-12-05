import type { ComponentType } from "react";
import CartPage from "../pages/cart";
import MyOrdersPage from "../pages/my-orders";
import NotFoundPage from "../pages/not-found";
import OrderDetailsPage from "../pages/order-details";
import ProductsPage from "../pages/products";
import ProfilePage from "../pages/profile";
import SignInPage from "../pages/sign-in";

export interface AppRoute {
  name: string;
  href: string;
  Component: ComponentType;
}

export const routes: AppRoute[] = [
  {
    name: "Products",
    href: "/",
    Component: ProductsPage,
  },
  {
    name: "My orders",
    href: "/my-orders",
    Component: MyOrdersPage,
  },
  {
    name: "Order details",
    href: "/orders/:id",
    Component: OrderDetailsPage,
  },
  {
    name: "Cart",
    href: "/cart",
    Component: CartPage,
  },
  {
    name: "Profile",
    href: "/profile",
    Component: ProfilePage,
  },
  {
    name: "Sign in",
    href: "/sign-in",
    Component: SignInPage,
  },
  {
    name: "Not found",
    href: "/not-found",
    Component: NotFoundPage,
  },
];
