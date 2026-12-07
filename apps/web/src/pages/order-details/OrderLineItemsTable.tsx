import {
  formatMinorToCurrency,
  type OrderCurrency,
  type OrderItemSnapshot,
} from "@orders/shared";
import { formatProductCategory } from "../../utils/format";

interface OrderLineItemsTableProps {
  items: OrderItemSnapshot[];
  currency: OrderCurrency;
}

export function OrderLineItemsTable({
  items,
  currency,
}: OrderLineItemsTableProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">Line items</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-5 py-3">
                Product
              </th>
              <th scope="col" className="px-4 py-3">
                Category
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Qty
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Unit price
              </th>
              <th scope="col" className="px-5 py-3 text-right">
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.map((item) => (
              <tr key={item.productId}>
                <td className="px-5 py-3.5">
                  <div className="font-medium text-slate-900">
                    {item.productName}
                  </div>
                  {item.outOfStockWarning ? (
                    <span className="mt-1 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                      Out-of-stock warning (backorder)
                    </span>
                  ) : null}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  {formatProductCategory(item.category)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                  {item.quantity}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-slate-700">
                  {formatMinorToCurrency(item.unitPriceMinor, currency)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                  {formatMinorToCurrency(item.lineSubtotalMinor, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
