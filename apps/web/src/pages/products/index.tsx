import { useMemo } from "react";
import { getProductPriceMinor, type OrderCurrency } from "@orders/shared";
import { useCart } from "../../hooks/use-cart";
import { useCustomer } from "../../hooks/use-customer";
import { MOCK_PRODUCTS } from "../../mock/catalog";
import { DEFAULT_ORDER_CURRENCY } from "../../utils/defaults";
import { ProductsView, type PricedProduct } from "./ProductsView";

export default function ProductsPage() {
  const { currentCustomer, isSignedIn } = useCustomer();
  const { getItemQuantity, addItem, updateQuantity } = useCart();

  const activeCurrency: OrderCurrency =
    currentCustomer?.orderCurrency ?? DEFAULT_ORDER_CURRENCY;

  const pricedProducts: PricedProduct[] = useMemo(
    () =>
      MOCK_PRODUCTS.map((product) => ({
        product,
        unitPriceMinor: getProductPriceMinor(product, activeCurrency),
      })),
    [activeCurrency],
  );

  const handleAddProduct = (productId: string) => {
    addItem(productId, 1);
  };

  return (
    <ProductsView
      products={pricedProducts}
      currency={activeCurrency}
      isSignedIn={isSignedIn}
      customerName={currentCustomer?.name}
      deliveryCountry={currentCustomer?.deliveryCountry}
      fallbackCurrency={DEFAULT_ORDER_CURRENCY}
      getItemQuantity={getItemQuantity}
      onAddProduct={handleAddProduct}
      onUpdateQuantity={updateQuantity}
    />
  );
}
