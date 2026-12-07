import { useState } from "react";
import { useParams } from "react-router-dom";
import type {
  Customer,
  Order,
  PaymentSimulationOutcome,
} from "@orders/shared";
import { useCustomer } from "../../hooks/use-customer";
import { useOrders } from "../../hooks/use-orders";
import {
  OrderDetailsView,
  type OrderActionFeedback,
  type OrderDetailsPageState,
} from "./OrderDetailsView";

interface ScopedFeedback extends OrderActionFeedback {
  orderId: string;
}

function resolveOrderDetailsState({
  isSignedIn,
  currentCustomer,
  orderId,
  getOrderById,
}: {
  isSignedIn: boolean;
  currentCustomer: Customer | null;
  orderId: string | undefined;
  getOrderById: (id: string) => Order | undefined;
}): OrderDetailsPageState {
  if (!isSignedIn || !currentCustomer) {
    return { status: "unauthorized" };
  }

  if (!orderId) {
    return { status: "not_found" };
  }

  const order = getOrderById(orderId);
  if (!order) {
    return { status: "not_found", orderId };
  }

  const isOwner =
    order.customerId === currentCustomer.id &&
    order.customerEmail.toLowerCase() === currentCustomer.email.toLowerCase();

  if (!isOwner) {
    return { status: "forbidden", orderId: order.id };
  }

  return { status: "ready", order };
}

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { currentCustomer, isSignedIn } = useCustomer();
  const { getOrderById, simulatePayment, requestRefund } = useOrders();
  const [feedback, setFeedback] = useState<ScopedFeedback | null>(null);

  const pageState = resolveOrderDetailsState({
    isSignedIn,
    currentCustomer,
    orderId: id,
    getOrderById,
  });

  const handleSimulatePayment = (outcome: PaymentSimulationOutcome) => {
    if (pageState.status !== "ready") {
      return;
    }

    const { order } = pageState;
    const result = simulatePayment(order.id, outcome);

    if (!result.ok) {
      setFeedback({
        orderId: order.id,
        kind: "error",
        message: result.error,
      });
      return;
    }

    setFeedback({
      orderId: order.id,
      kind: outcome === "success" ? "success" : "warning",
      message:
        outcome === "success"
          ? "Payment succeeded. Order is now paid and confirmation email has been sent."
          : "Payment simulation failed. You can retry payment before the order expires.",
    });
  };

  const handleRequestRefund = () => {
    if (pageState.status !== "ready") {
      return;
    }

    const { order } = pageState;
    const result = requestRefund(order.id);

    if (!result.ok) {
      setFeedback({
        orderId: order.id,
        kind: "error",
        message: result.error,
      });
      return;
    }

    setFeedback({
      orderId: order.id,
      kind: "success",
      message: "Full refund processed. Order status is now refunded.",
    });
  };

  const activeFeedback =
    feedback && id && feedback.orderId === id
      ? { kind: feedback.kind, message: feedback.message }
      : null;

  return (
    <OrderDetailsView
      state={pageState}
      feedback={activeFeedback}
      onSimulatePayment={handleSimulatePayment}
      onRequestRefund={handleRequestRefund}
    />
  );
}
