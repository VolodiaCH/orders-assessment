export type DeliveryCountry = "GB" | "IE";
export type OrderCurrency = "GBP" | "EUR";
export type ProductCategory = "furniture" | "electronics" | null;

export type OrderStatus = "pending_payment" | "paid" | "expired" | "refunded";
export type PaymentStatus = "unpaid" | "failed" | "paid" | "refunded";
export type EmailNotificationStatus = "pending" | "sent" | "failed";

export interface DiscountCoupon {
  code: string;
  expired: boolean;
  discountPercentage: number;
  category: ProductCategory;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  deliveryCountry: DeliveryCountry;
  orderCurrency: OrderCurrency;
  completedOrdersCount: number;
  abandonedOrdersCount: number;
  discountCoupons: DiscountCoupon[];
}

export interface PriceList {
  gbpMinor?: number;
  eurMinor?: number;
}

export interface Product {
  id: string;
  name: string;
  shortDescription: string;
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  category: ProductCategory;
  priceList: PriceList;
}

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  productId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  outOfStockWarning?: boolean;
}

export interface OrderPricingBreakdown {
  currency: OrderCurrency;
  deliveryCountry: DeliveryCountry;
  subtotalMinor: number;
  discountMinor: number;
  taxableAmountMinor: number;
  vatRatePercentage: number;
  vatMinor: number;
  totalMinor: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  appliedCouponCode?: string | null;
  items: OrderItemSnapshot[];
  pricing: OrderPricingBreakdown;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  emailStatus?: EmailNotificationStatus;
  createdAt: string;
  expiresAt: string;
}

export interface CreateOrderRequest {
  customerEmail: string;
  items: OrderItemInput[];
  couponCode?: string;
}

export interface CreateCouponRequest {
  code: string;
  discountPercentage: number;
  category: ProductCategory;
  expired: boolean;
}

export interface UpdateCouponRequest {
  expired: boolean;
}

export type PaymentSimulationOutcome = "success" | "failed";

export interface SimulatePaymentRequest {
  outcome: PaymentSimulationOutcome;
}

export type SimulatePaymentResponse = Order;

export type RefundOrderResponse = Order;

export interface HealthCheckResponse {
  status: "ok" | "error";
  database: "up" | "down";
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "CUSTOMER_NOT_FOUND"
  | "PRODUCT_NOT_FOUND"
  | "OUT_OF_STOCK"
  | "INSUFFICIENT_STOCK"
  | "INVALID_COUPON"
  | "ORDER_NOT_FOUND"
  | "ORDER_EXPIRED"
  | "INVALID_ORDER_STATE"
  | "COUPON_CONFLICT"
  | "COUPON_NOT_FOUND"
  | "INTERNAL_ERROR";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}
