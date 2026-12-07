# Business Rules & Engineering Conventions

## 1. Domain & Financial Rules
- **Minor Currency Units:** All monetary values (prices, discounts, taxable amounts, VAT, totals) must be stored and calculated in integer minor units (pence/cents). Convert to major units only at display time via `formatMinorToCurrency`.
- **Rounding:** Use `Math.round` consistently on percentage calculations (discounts and VAT).
- **Discount Application:**
  - Discounts apply **before** VAT.
  - Expired coupons (`expired: true`) must be rejected or ignored with clear feedback.
  - If `coupon.category === null`, discount applies to all order items.
  - If `coupon.category` is specified (`"furniture"` | `"electronics"`), discount applies **only** to items matching that category.
- **VAT Rules (MVP):**
  - Supported countries: `"GB"` (GBP) and `"IE"` (EUR).
  - Standard VAT rate applies based on customer `deliveryCountry` (`GB`: 20%, `IE`: 23%) on the post-discount taxable subtotal.
  - Orders store an immutable pricing/VAT snapshot at creation time.
- **Stock Rules:**
  - `inStock === 0` and `allowSellingWhenOutOfStock === false` -> block ordering.
  - `inStock === 0` and `allowSellingWhenOutOfStock === true` -> allow ordering with an explicit out-of-stock warning.
  - Stock is reserved on order creation and restored upon `expired` or `refunded` transitions.
- **Expiration & Notifications:**
  - Unpaid orders expire 10 minutes after creation (`expires_at`), independent of active user sessions.
  - Confirmation email runs asynchronously after successful payment; email failures never roll back `paid` status and remain retryable.

## 2. Code & Architectural Conventions
- **SOLID & Separation of Concerns:**
  - Keep business/domain logic out of React views (`*View.tsx`).
  - Keep backend REST handlers thin; delegate business rules and transactions to domain services/repositories.
  - Keep `@orders/shared` pure (no React, Express, DB, or `localStorage` imports).
- **Frontend Structure:**
  - Pages follow `index.tsx` (container: data/loading/error/handlers) + `*View.tsx` (presentational UI).
  - Context files export only Provider components; custom hooks live in `src/hooks/`.
  - `localStorage` access is encapsulated inside contexts/storage adapters with safe `try/catch` JSON parsing.
- **MVP Pragmatism:**
  - Mock data, simulated payment/email adapters, and single-process workers are intentional for MVP.
  - Do not flag intentional MVP simplifications unless they block future production extension, violate domain invariants, or introduce tight coupling.