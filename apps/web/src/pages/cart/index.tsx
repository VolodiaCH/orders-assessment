import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  calculateOrderPricing,
  getProductStockStatus,
  type DeliveryCountry,
  type OrderCurrency,
  type PricedCartLine,
} from "@orders/shared";
import { useCart } from "../../hooks/use-cart";
import { useCustomer } from "../../hooks/use-customer";
import { useOrders } from "../../hooks/use-orders";
import { useProducts } from "../../hooks/use-products";
import { buildPricedCartLines } from "../../utils/cart-lines";
import {
  DEFAULT_DELIVERY_COUNTRY,
  DEFAULT_ORDER_CURRENCY,
} from "../../utils/defaults";
import { CartView } from "./CartView";

export default function CartPage() {
  const navigate = useNavigate();
  const { currentCustomer, isSignedIn } = useCustomer();
  const { items, updateQuantity, removeItem, clearCart } = useCart();
  const { createOrder } = useOrders();
  const { products, isLoading, error, refetch } = useProducts();

  const [selectedCouponCode, setSelectedCouponCode] = useState<string>("");
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  useEffect(() => {
    // Re-check stock/prices every time the cart is opened, since this is the
    // last step before creating an order.
    void refetch();
  }, [refetch]);

  const currency: OrderCurrency =
    currentCustomer?.orderCurrency ?? DEFAULT_ORDER_CURRENCY;
  const deliveryCountry: DeliveryCountry =
    currentCustomer?.deliveryCountry ?? DEFAULT_DELIVERY_COUNTRY;

  const activeCoupons = useMemo(
    () =>
      (currentCustomer?.discountCoupons ?? []).filter(
        (coupon) => !coupon.expired,
      ),
    [currentCustomer],
  );

  const selectedCoupon = useMemo(
    () =>
      activeCoupons.find((coupon) => coupon.code === selectedCouponCode) ?? null,
    [activeCoupons, selectedCouponCode],
  );

  const pricedLines: PricedCartLine[] = useMemo(
    () => buildPricedCartLines(items, products, currency),
    [items, products, currency],
  );

  const orphanedItemCount = items.length - pricedLines.length;

  const missingPriceLines = pricedLines.filter(
    (line) => line.unitPriceMinor === null,
  );
  const blockingStockLines = pricedLines.filter(
    (line) => getProductStockStatus(line.product, line.quantity).isBlockingStock,
  );
  const backorderLines = pricedLines.filter(
    (line) => getProductStockStatus(line.product, line.quantity).isBackorder,
  );

  const pricing = useMemo(
    () =>
      calculateOrderPricing(
        pricedLines,
        currency,
        deliveryCountry,
        selectedCoupon,
      ),
    [pricedLines, currency, deliveryCountry, selectedCoupon],
  );

  const canCreateOrder =
    isSignedIn &&
    currentCustomer !== null &&
    !isLoading &&
    !isCreatingOrder &&
    error === null &&
    pricedLines.length > 0 &&
    missingPriceLines.length === 0 &&
    blockingStockLines.length === 0;

  const handleCreateOrder = async () => {
    if (!canCreateOrder || !currentCustomer) {
      return;
    }

    setIsCreatingOrder(true);
    setOrderError(null);

    const result = await createOrder({
      customerEmail: currentCustomer.email,
      items,
      couponCode: selectedCoupon?.code ?? null,
    });

    setIsCreatingOrder(false);

    if (!result.ok) {
      setOrderError(result.error);
      return;
    }

    await refetch();
    setSelectedCouponCode("");
    clearCart();
    navigate(`/orders/${result.order.id}`);
  };

  return (
    <CartView
      pricedLines={pricedLines}
      currency={currency}
      deliveryCountry={deliveryCountry}
      isSignedIn={isSignedIn}
      customerName={currentCustomer?.name}
      activeCoupons={activeCoupons}
      selectedCoupon={selectedCoupon}
      pricing={pricing}
      hasCartItems={items.length > 0}
      isLoadingProducts={isLoading}
      productsError={error}
      hasMissingPriceLines={missingPriceLines.length > 0}
      hasBlockingStockLines={blockingStockLines.length > 0}
      hasBackorderLines={backorderLines.length > 0}
      orphanedItemCount={orphanedItemCount}
      canCreateOrder={canCreateOrder}
      isCreatingOrder={isCreatingOrder}
      orderError={orderError}
      onSelectCoupon={setSelectedCouponCode}
      onUpdateQuantity={updateQuantity}
      onRemoveItem={removeItem}
      onClearCart={clearCart}
      onCreateOrder={handleCreateOrder}
    />
  );
}
