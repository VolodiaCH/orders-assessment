import type { Customer } from "@orders/shared";

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "cust-gb-1",
    name: "Oliver Bennett",
    email: "oliver.bennett@example.co.uk",
    deliveryCountry: "GB",
    orderCurrency: "GBP",
    completedOrdersCount: 4,
    abandonedOrdersCount: 1,
    discountCoupons: [
      {
        code: "TECH15",
        expired: false,
        discountPercentage: 15,
        category: "electronics",
      },
      {
        code: "OLD20",
        expired: true,
        discountPercentage: 20,
        category: null,
      },
    ],
  },
  {
    id: "cust-ie-1",
    name: "Aoife Murphy",
    email: "aoife.murphy@example.ie",
    deliveryCountry: "IE",
    orderCurrency: "EUR",
    completedOrdersCount: 2,
    abandonedOrdersCount: 0,
    discountCoupons: [
      {
        code: "ALL10",
        expired: false,
        discountPercentage: 10,
        category: null,
      },
      {
        code: "HOME25",
        expired: false,
        discountPercentage: 25,
        category: "furniture",
      },
    ],
  },
  {
    id: "cust-gb-2",
    name: "Hannah Patel",
    email: "hannah.patel@example.co.uk",
    deliveryCountry: "GB",
    orderCurrency: "GBP",
    completedOrdersCount: 0,
    abandonedOrdersCount: 2,
    discountCoupons: [],
  },
];
