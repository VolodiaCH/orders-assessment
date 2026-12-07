import { useMemo, useState } from "react";
import {
  calculateLineSubtotalMinor,
  calculateOrderPricing,
  getProductPriceMinor,
  getProductStockStatus,
  type DeliveryCountry,
  type Order,
  type OrderCurrency,
  type OrderItemSnapshot,
  type PricedCartLine,
} from "@orders/shared";
import { useCart } from "../../hooks/use-cart";
import { useCustomer } from "../../hooks/use-customer";
import { MOCK_PRODUCTS } from "../../mock/catalog";
import {
  ORDERS_STORAGE_KEY,
  isOrders,
  readStorage,
  writeStorage,
} from "../../utils/storage";
import { CartView } from "./CartView";

const FALLBACK_CURRENCY: OrderCurrency = "GBP";
const FALLBACK_COUNTRY: DeliveryCountry = "GB";

export default function CartPage() {
  const { currentCustomer, isSignedIn } = useCustomer();
  const { items, updateQuantity, removeItem, clearCart } = useCart();

  const [selectedCouponCode, setSelectedCouponCode] = useState<string>("");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const currency: OrderCurrency =
    currentCustomer?.orderCurrency ?? FALLBACK_CURRENCY;
  const deliveryCountry: DeliveryCountry =
    currentCustomer?.deliveryCountry ?? FALLBACK_COUNTRY;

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

  const pricedLines: PricedCartLine[] = useMemo(() => {
    return items.flatMap((cartItem) => {
      const product = MOCK_PRODUCTS.find((p) => p.id === cartItem.productId);
      if (!product) {
        return [];
      }

      const unitPriceMinor = getProductPriceMinor(product, currency);
      const lineSubtotalMinor =
        unitPriceMinor !== null
          ? calculateLineSubtotalMinor(unitPriceMinor, cartItem.quantity)
          : null;

      return [
        {
          product,
          quantity: cartItem.quantity,
          unitPriceMinor,
          lineSubtotalMinor,
        },
      ];
    });
  }, [items, currency]);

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

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    const orderItems: OrderItemSnapshot[] = pricedLines.map((line) => ({
      productId: line.product.id,
      productName: line.product.name,
      category: line.product.category,
      quantity: line.quantity,
      unitPriceMinor: line.unitPriceMinor ?? 0,
      lineSubtotalMinor: line.lineSubtotalMinor ?? 0,
      outOfStockWarning: getProductStockStatus(line.product, line.quantity)
        .isBackorder,
    }));

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID()}`,
      customerId: currentCustomer.id,
      customerEmail: currentCustomer.email,
      customerName: currentCustomer.name,
      appliedCouponCode:
        pricing.discountMinor > 0 && selectedCoupon
          ? selectedCoupon.code
          : null,
      items: orderItems,
      pricing,
      orderStatus: "pending_payment",
      paymentStatus: "unpaid",
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    const existingOrders = readStorage<Order[]>(
      ORDERS_STORAGE_KEY,
      [],
      isOrders,
    );
    writeStorage(ORDERS_STORAGE_KEY, [newOrder, ...existingOrders]);
    setCreatedOrder(newOrder);
    setSelectedCouponCode("");
    clearCart();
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
      createdOrder={createdOrder}
      onSelectCoupon={setSelectedCouponCode}
      onUpdateQuantity={updateQuantity}
      onRemoveItem={removeItem}
      onClearCart={clearCart}
      onCreateOrder={handleCreateOrder}
    />
  );
}
