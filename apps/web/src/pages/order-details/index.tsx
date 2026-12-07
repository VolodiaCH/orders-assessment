import { useParams } from "react-router-dom";
import { OrderDetailsView } from "./OrderDetailsView";

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();

  return <OrderDetailsView orderId={id} />;
}
