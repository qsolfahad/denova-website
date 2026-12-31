import "server-only";
import type { Order, PaymentMethod, PaymentStatus } from "@/lib/schemas";

/**
 * Payment architecture.
 *
 * Checkout only talks to PaymentProvider, so adding a Pakistani gateway (Safepay, PayFast,
 * JazzCash, Easypaisa or a bank gateway) means writing ONE adapter and returning it from
 * onlineProvider(). Until then online payment is reported as unavailable everywhere:
 * the option is disabled in checkout and refused by the order API.
 */
export interface PaymentProvider {
  id: string;
  initialStatus: PaymentStatus;
  /** Called after the order is saved. Returns where to send the customer to pay, if anywhere. */
  begin(order: Order): Promise<{ redirectUrl: string | null }>;
}

export interface OnlinePaymentProvider extends PaymentProvider {
  /**
   * Must verify the gateway's signature against the raw body before trusting anything in it,
   * and must return null when verification fails.
   */
  verifyWebhook(rawBody: string, headers: Headers): Promise<{
    orderNumber: string;
    status: Extract<PaymentStatus, "paid" | "failed" | "refunded">;
    amount: number;
    reference: string;
  } | null>;
}

const cashOnDelivery: PaymentProvider = {
  id: "cod",
  initialStatus: "due_on_delivery",
  begin: async () => ({ redirectUrl: null }),
};

/** Register the finished adapter here, for example:
 *  if (process.env.PAYMENT_GATEWAY === "safepay") return createSafepayProvider(); */
export function onlineProvider(): OnlinePaymentProvider | null {
  return null;
}

export function providerFor(method: PaymentMethod): PaymentProvider | null {
  return method === "cod" ? cashOnDelivery : onlineProvider();
}

export const isOnlinePaymentReady = () => onlineProvider() !== null;
