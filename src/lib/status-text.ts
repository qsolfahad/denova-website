import type { OrderStatus, PaymentStatus } from "./schemas";

export const statusText: Record<OrderStatus, { label: string; meaning: string }> = {
  pending: { label: "Pending", meaning: "We have your order and will confirm it next." },
  confirmed: { label: "Confirmed", meaning: "Your order is confirmed and waiting to be packed." },
  processing: { label: "Processing", meaning: "Your order is being packed." },
  shipped: { label: "Shipped", meaning: "Your order is on its way. Keep your phone nearby for the rider." },
  delivered: { label: "Delivered", meaning: "Your order has arrived. We hope you love it." },
  cancelled: { label: "Cancelled", meaning: "This order was cancelled and will not be delivered." },
};

export const paymentText: Record<PaymentStatus, string> = {
  due_on_delivery: "Cash, due on delivery",
  awaiting_payment: "Online, waiting for payment",
  paid: "Paid",
  failed: "Online payment failed",
  refunded: "Refunded",
  not_collected: "Nothing was charged",
};
