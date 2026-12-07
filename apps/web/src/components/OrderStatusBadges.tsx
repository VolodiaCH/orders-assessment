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

function StatusBadge({
  meta,
  prefix,
  size = "sm",
}: {
  meta: StatusBadgeMeta;
  prefix?: string;
  size?: "sm" | "md";
}) {
  const paddingClass = size === "md" ? "px-2.5 py-1 gap-1" : "px-2 py-0.5";

  return (
    <span
      className={`inline-flex items-center rounded text-xs font-semibold ${paddingClass} ${meta.className}`}
    >
      {prefix ? <span className="font-normal opacity-75">{prefix}:</span> : null}
      <span>{meta.label}</span>
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge meta={ORDER_STATUS_META[status]} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge meta={PAYMENT_STATUS_META[status]} />;
}

interface OrderStatusBadgesProps {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  emailStatus?: EmailNotificationStatus;
}

export function OrderStatusBadges({
  orderStatus,
  paymentStatus,
  emailStatus = "pending",
}: OrderStatusBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge prefix="Order" meta={ORDER_STATUS_META[orderStatus]} size="md" />
      <StatusBadge
        prefix="Payment"
        meta={PAYMENT_STATUS_META[paymentStatus]}
        size="md"
      />
      <StatusBadge prefix="Email" meta={EMAIL_STATUS_META[emailStatus]} size="md" />
    </div>
  );
}
