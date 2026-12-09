import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type {
  Customer,
  Order,
  PaymentSimulationOutcome,
} from "@orders/shared";
import { ApiRequestError } from "../../api/client";
import { useCustomer } from "../../hooks/use-customer";
import { useOrders } from "../../hooks/use-orders";
import { toErrorMessage } from "../../utils/errors";
import {
  OrderDetailsView,
  type OrderActionFeedback,
  type OrderDetailsPageState,
} from "./OrderDetailsView";

function resolveOrderDetailsState({
  isSignedIn,
  currentCustomer,
  orderId,
  isLoading,
  isOrderNotFound,
  loadError,
  order,
}: {
  isSignedIn: boolean;
  currentCustomer: Customer | null;
  orderId: string | undefined;
  isLoading: boolean;
  isOrderNotFound: boolean;
  loadError: string | null;
  order: Order | null;
}): OrderDetailsPageState {
  if (!isSignedIn || !currentCustomer) {
    return { status: "unauthorized" };
  }

  if (!orderId) {
    return { status: "not_found" };
  }

  if (isLoading) {
    return { status: "loading" };
  }

  if (isOrderNotFound) {
    return { status: "not_found", orderId };
  }

  if (loadError) {
    return { status: "error", message: loadError };
  }

  if (!order) {
    return { status: "not_found", orderId };
  }

  const isOwner =
    order.customerEmail.toLowerCase() === currentCustomer.email.toLowerCase();

  if (!isOwner) {
    return { status: "forbidden", orderId: order.id };
  }

  return { status: "ready", order };
}

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { currentCustomer, isSignedIn } = useCustomer();
  const { fetchOrderById, simulatePayment, requestRefund } = useOrders();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOrderNotFound, setIsOrderNotFound] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);
  const [feedback, setFeedback] = useState<OrderActionFeedback | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadOrder(orderId: string) {
      setIsLoading(true);
      setFeedback(null);
      try {
        const loadedOrder = await fetchOrderById(orderId);
        if (!isActive) {
          return;
        }
        setOrder(loadedOrder);
        setLoadError(null);
        setIsOrderNotFound(false);
      } catch (err) {
        if (isActive) {
          if (err instanceof ApiRequestError && err.code === "ORDER_NOT_FOUND") {
            setLoadError(null);
            setIsOrderNotFound(true);
          } else {
            setLoadError(toErrorMessage(err, "Failed to load order."));
            setIsOrderNotFound(false);
          }
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    if (id) {
      void loadOrder(id);
    }

    return () => {
      isActive = false;
    };
  }, [id, fetchOrderById]);

  const pageState = resolveOrderDetailsState({
    isSignedIn,
    currentCustomer,
    orderId: id,
    isLoading,
    isOrderNotFound,
    loadError,
    order,
  });

  const handleSimulatePayment = async (outcome: PaymentSimulationOutcome) => {
    if (pageState.status !== "ready" || isActionPending) {
      return;
    }

    setIsActionPending(true);
    const result = await simulatePayment(pageState.order.id, outcome);
    setIsActionPending(false);

    if (!result.ok) {
      setFeedback({ kind: "error", message: result.error });
      return;
    }

    setOrder(result.order);
    setFeedback({
      kind: outcome === "success" ? "success" : "warning",
      message:
        outcome === "success"
          ? "Payment succeeded. Order is now paid and confirmation email has been sent."
          : "Payment simulation failed. You can retry payment before the order expires.",
    });
  };

  const handleRequestRefund = async () => {
    if (pageState.status !== "ready" || isActionPending) {
      return;
    }

    setIsActionPending(true);
    const result = await requestRefund(pageState.order.id);
    setIsActionPending(false);

    if (!result.ok) {
      setFeedback({ kind: "error", message: result.error });
      return;
    }

    setOrder(result.order);
    setFeedback({
      kind: "success",
      message: "Full refund processed. Order status is now refunded.",
    });
  };

  return (
    <OrderDetailsView
      state={pageState}
      feedback={feedback}
      isActionPending={isActionPending}
      onSimulatePayment={handleSimulatePayment}
      onRequestRefund={handleRequestRefund}
    />
  );
}
