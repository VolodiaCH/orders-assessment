import type { Product } from "@orders/shared";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-desk-1",
    name: "Oak Standing Desk",
    shortDescription: "Solid oak tabletop with quiet dual-motor frame.",
    inStock: 6,
    allowSellingWhenOutOfStock: false,
    category: "furniture",
    priceList: {
      gbpMinor: 42000,
      eurMinor: 49000,
    },
  },
  {
    id: "prod-mech-kb-1",
    name: "Low-Profile Mechanical Keyboard",
    shortDescription: "Wireless tactile switches with USB-C and Bluetooth.",
    inStock: 12,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: {
      gbpMinor: 12900,
      eurMinor: 14900,
    },
  },
  {
    id: "prod-lamp-1",
    name: "Matte Desk Lamp",
    shortDescription: "Warm adjustable LED task light for evening work.",
    inStock: 0,
    allowSellingWhenOutOfStock: true,
    category: "furniture",
    priceList: {
      gbpMinor: 6500,
      eurMinor: 7500,
    },
  },
  {
    id: "prod-cable-1",
    name: "Braided USB-C Cable (2m)",
    shortDescription: "High-speed data and charging cable.",
    inStock: 0,
    allowSellingWhenOutOfStock: false,
    category: "electronics",
    priceList: {
      gbpMinor: 1900,
      eurMinor: 2200,
    },
  },
  {
    id: "prod-notebook-1",
    name: "Dot Grid Field Notebook",
    shortDescription: "A5 hardcover notebook with 160 heavy pages.",
    inStock: 25,
    allowSellingWhenOutOfStock: false,
    category: null,
    priceList: {
      gbpMinor: 1400,
      eurMinor: 1600,
    },
  },
];
