import { useMemo, useState } from "react";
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
import { MOCK_PRODUCTS } from "../../mock/catalog";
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

  const [selectedCouponCode, setSelectedCouponCode] = useState<string>("");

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
    () => buildPricedCartLines(items, MOCK_PRODUCTS, currency),
    [items, currency],
  );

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
    pricedLines.length > 0 &&
    missingPriceLines.length === 0 &&
    blockingStockLines.length === 0;

  const handleCreateOrder = () => {
    if (!canCreateOrder || !currentCustomer) {
      return;
    }

    const newOrder = createOrder({
      customer: currentCustomer,
      items,
      coupon: selectedCoupon,
    });

    setSelectedCouponCode("");
    clearCart();
    navigate(`/orders/${newOrder.id}`);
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
      hasMissingPriceLines={missingPriceLines.length > 0}
      hasBlockingStockLines={blockingStockLines.length > 0}
      hasBackorderLines={backorderLines.length > 0}
      canCreateOrder={canCreateOrder}
      onSelectCoupon={setSelectedCouponCode}
      onUpdateQuantity={updateQuantity}
      onRemoveItem={removeItem}
      onClearCart={clearCart}
      onCreateOrder={handleCreateOrder}
    />
  );
}
