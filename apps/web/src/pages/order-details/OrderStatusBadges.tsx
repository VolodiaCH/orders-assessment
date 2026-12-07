import type {
  EmailNotificationStatus,
  OrderStatus,
  PaymentStatus,
} from "@orders/shared";

interface StatusBadgeMeta {
  label: string;
  className: string;
}

const ORDER_STATUS_META: Record<OrderStatus, StatusBadgeMeta> = {
  pending_payment: {
    label: "Pending payment",
    className: "bg-amber-100 text-amber-900",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-900",
  },
  expired: {
    label: "Expired",
    className: "bg-slate-200 text-slate-700",
  },
  refunded: {
    label: "Refunded",
    className: "bg-indigo-100 text-indigo-900",
  },
};

const PAYMENT_STATUS_META: Record<PaymentStatus, StatusBadgeMeta> = {
  unpaid: {
    label: "Unpaid",
    className: "bg-amber-100 text-amber-900",
  },
  failed: {
    label: "Failed",
    className: "bg-red-100 text-red-800",
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-100 text-emerald-900",
  },
  refunded: {
    label: "Refunded",
    className: "bg-indigo-100 text-indigo-900",
  },
};

const EMAIL_STATUS_META: Record<EmailNotificationStatus, StatusBadgeMeta> = {
  pending: {
    label: "Pending",
    className: "bg-slate-100 text-slate-700",
  },
  sent: {
    label: "Sent",
    className: "bg-emerald-100 text-emerald-900",
  },
  failed: {
    label: "Failed",
    className: "bg-red-100 text-red-800",
  },
};

interface OrderStatusBadgesProps {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  emailStatus?: EmailNotificationStatus;
}

function StatusPill({
  prefix,
  meta,
}: {
  prefix: string;
  meta: StatusBadgeMeta;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      <span className="font-normal opacity-75">{prefix}:</span>
      <span>{meta.label}</span>
    </span>
  );
}

export function OrderStatusBadges({
  orderStatus,
  paymentStatus,
  emailStatus = "pending",
}: OrderStatusBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusPill prefix="Order" meta={ORDER_STATUS_META[orderStatus]} />
      <StatusPill prefix="Payment" meta={PAYMENT_STATUS_META[paymentStatus]} />
      <StatusPill prefix="Email" meta={EMAIL_STATUS_META[emailStatus]} />
    </div>
  );
}
