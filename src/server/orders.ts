import "server-only";
import { randomInt } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { calculateTotals } from "@/lib/pricing";
import {
  settingsSchema,
  type CartItems,
  type CheckoutInput,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Settings,
} from "@/lib/schemas";
import { seedSettings } from "@/data/site";
import { toProduct } from "./catalogue";
import { db } from "./firebase-admin";
import { ApiError, type User } from "./http";
import { providerFor } from "./payments";

// No 0/O or 1/I, so numbers can be read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newOrderNumber = () => "DN-" + Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export type QuoteIssue = { id: string; message: string; available: number };
export type Quote = { items: OrderItem[]; issues: QuoteIssue[]; subtotal: number; deliveryFee: number; total: number };

/** Prices a bag from database documents only. Nothing the browser says about price is used. */
export function priceItems(
  requested: CartItems,
  snaps: FirebaseFirestore.DocumentSnapshot[],
  settings: Settings,
): Quote {
  const items: OrderItem[] = [];
  const issues: QuoteIssue[] = [];
  requested.forEach(({ id, quantity }, i) => {
    const snap = snaps[i];
    const product = snap.exists ? toProduct(snap.id, snap.data()!) : null;
    if (!product || !product.active) {
      issues.push({ id, available: 0, message: `${product?.name ?? "One perfume in your bag"} is no longer available` });
      return;
    }
    if (product.stock < quantity)
      issues.push({
        id,
        available: product.stock,
        message: product.stock === 0 ? `${product.name} is out of stock` : `Only ${product.stock} of ${product.name} left in stock`,
      });
    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.cutout ?? product.images[0]?.url ?? null,
      sizeMl: product.sizeMl,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
    });
  });
  return { items, issues, ...calculateTotals(items, settings) };
}

const productRefs = (items: CartItems) => items.map((i) => db().collection("products").doc(i.id));
const parseSettings = (snap: FirebaseFirestore.DocumentSnapshot) => settingsSchema.parse({ ...seedSettings, ...snap.data() });

export async function quoteCart(items: CartItems): Promise<Quote> {
  const [settingsSnap, ...snaps] = await db().getAll(db().doc("settings/store"), ...productRefs(items));
  return priceItems(items, snaps, parseSettings(settingsSnap));
}

export function toOrder(data: FirebaseFirestore.DocumentData): Order {
  const order = { ...data } as Omit<Order, "createdAt"> & { createdAt: Timestamp; updatedAt?: Timestamp };
  delete order.updatedAt;
  return { ...order, createdAt: order.createdAt.toDate().toISOString() };
}

/**
 * Creates an order in one transaction: re-reads price and stock, takes the stock, saves the
 * order and records the request id. If anything changes meanwhile Firestore retries it all,
 * so stock can't be sold twice and a repeated request returns the first order.
 */
export async function placeOrder(input: CheckoutInput, user: User | null) {
  const provider = providerFor(input.paymentMethod);
  if (!provider) throw new ApiError(400, "Online payment is not available yet. Choose cash on delivery.");

  const store = db();
  const requestRef = store.collection("order_requests").doc(input.requestId);
  const refs = productRefs(input.items);

  const { order, created } = await store.runTransaction(async (tx) => {
    const orderRef = store.collection("orders").doc(newOrderNumber());
    const [request, settingsSnap, clash, ...snaps] = await tx.getAll(
      requestRef,
      store.doc("settings/store"),
      orderRef,
      ...refs,
    );
    if (request.exists) {
      const earlier = await tx.get(store.collection("orders").doc(request.data()!.orderNumber));
      return { order: toOrder(earlier.data()!), created: false };
    }
    if (clash.exists) throw new ApiError(500, "We could not create an order number. Try again.");

    const quote = priceItems(input.items, snaps, parseSettings(settingsSnap));
    if (quote.issues.length)
      throw new ApiError(409, "Your bag changed while you were checking out. Review it below.", { code: "bag_changed", quote });
    if (quote.total !== input.expectedTotal)
      throw new ApiError(409, "A price or delivery charge changed. Review the new total, then place your order.", {
        code: "total_changed",
        quote,
      });

    const now = Timestamp.now();
    const data = {
      number: orderRef.id,
      status: "pending" as const,
      statusHistory: [{ status: "pending" as const, at: now.toDate().toISOString() }],
      customer: input.customer,
      shipping: input.shipping,
      items: quote.items,
      subtotal: quote.subtotal,
      deliveryFee: quote.deliveryFee,
      total: quote.total,
      currency: "PKR" as const,
      paymentMethod: input.paymentMethod,
      paymentStatus: provider.initialStatus,
      userId: user?.uid ?? null,
      createdAt: now,
    };
    input.items.forEach((item, i) => tx.update(refs[i], { stock: FieldValue.increment(-item.quantity) }));
    tx.create(orderRef, data);
    tx.create(requestRef, { orderNumber: orderRef.id, createdAt: now });
    return { order: toOrder(data), created: true };
  });

  const { redirectUrl } = await provider.begin(order);
  return { order, created, redirectUrl };
}

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
export const nextStatuses = (status: OrderStatus) => NEXT[status];

/** Moves an order one step along. Cancelling puts the bottles back in stock, once. */
export async function updateOrderStatus(number: string, status: OrderStatus): Promise<Order> {
  const store = db();
  const ref = store.collection("orders").doc(number);
  return store.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError(404, "This order was not found.");
    const order = toOrder(snap.data()!);
    if (order.status === status) return order;
    if (!NEXT[order.status].includes(status))
      throw new ApiError(409, `An order that is ${order.status} can't be changed to ${status}.`);

    const change: Partial<Order> = {
      status,
      statusHistory: [...order.statusHistory, { status, at: new Date().toISOString() }],
    };
    if (order.paymentMethod === "cod" && status === "delivered") change.paymentStatus = "paid";
    if (order.paymentMethod === "cod" && status === "cancelled") change.paymentStatus = "not_collected";

    if (status === "cancelled") {
      const refs = order.items.map((i) => store.collection("products").doc(i.productId));
      const products = await tx.getAll(...refs);
      products.forEach((p, i) => {
        if (p.exists) tx.update(refs[i], { stock: FieldValue.increment(order.items[i].quantity) });
      });
    }
    tx.update(ref, { ...change, updatedAt: FieldValue.serverTimestamp() });
    return { ...order, ...change };
  });
}

/** Orders placed while signed in, plus guest orders for the same address once it is verified. */
export async function ordersForUser(user: User): Promise<Order[]> {
  const orders = db().collection("orders");
  const queries = [orders.where("userId", "==", user.uid).orderBy("createdAt", "desc").limit(50).get()];
  if (user.email && user.emailVerified)
    queries.push(orders.where("customer.email", "==", user.email).orderBy("createdAt", "desc").limit(50).get());
  const found = new Map<string, Order>();
  for (const snap of await Promise.all(queries)) for (const d of snap.docs) found.set(d.id, toOrder(d.data()));
  return [...found.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
