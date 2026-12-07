import type { Customer } from "@orders/shared";

interface AccountField {
  label: string;
  value: string | number;
}

export function AccountDetailsCard({ customer }: { customer: Customer }) {
  const fields: AccountField[] = [
    { label: "Name", value: customer.name },
    { label: "Email", value: customer.email },
    { label: "Delivery country", value: customer.deliveryCountry },
    { label: "Order currency", value: customer.orderCurrency },
    { label: "Completed orders", value: customer.completedOrdersCount },
    { label: "Abandoned orders", value: customer.abandonedOrdersCount },
  ];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-base font-semibold text-slate-900">
        Account details
      </h2>

      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <div
            key={field.label}
            className="rounded border border-slate-100 bg-slate-50 p-3"
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {field.label}
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {field.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
