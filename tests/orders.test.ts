import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { seedProducts } from "@/data/products";
import { seedSettings } from "@/data/site";
import { checkoutSchema, type CheckoutInput } from "@/lib/schemas";
import { FakeFirestore } from "./fake-firestore";

let store = new FakeFirestore();
vi.mock("@/server/firebase-admin", () => ({ db: () => store, isBackendConfigured: () => true }));
vi.mock("next/cache", () => ({ revalidateTag: () => {}, unstable_cache: (fn: unknown) => fn }));

const { placeOrder, quoteCart, updateOrderStatus, ordersForUser } = await import("@/server/orders");
const { saveProduct } = await import("@/server/catalogue");

const stock = (id: string) => store.docs.get(`products/${id}`)!.data.stock;
const orderCount = () => [...store.docs.keys()].filter((k) => k.startsWith("orders/")).length;
const checkout = (change: Partial<Record<keyof CheckoutInput, unknown>> = {}) =>
  checkoutSchema.parse({
    customer: { fullName: "Ayesha Khan", email: "Ayesha@Example.com", phone: "0300 1234567", whatsapp: "" },
    shipping: { house: "12", street: "Main Boulevard", area: "Gulberg", city: "Lahore", province: "Punjab", postalCode: "", instructions: "" },
    paymentMethod: "cod",
    items: [{ id: "dark-romance", quantity: 2 }],
    expectedTotal: 2950 * 2 + 250,
    requestId: randomUUID(),
    ...change,
  });

beforeEach(() => {
  store = new FakeFirestore();
  for (const { id, ...p } of seedProducts) store.write(`products/${id}`, { ...p, stock: 5 });
  store.write("settings/store", { ...seedSettings });
});

describe("placing an order", () => {
  it("prices from the database, takes stock and stores a snapshot", async () => {
    const { order, created } = await placeOrder(checkout(), null);
    expect(created).toBe(true);
    expect(order).toMatchObject({ status: "pending", paymentStatus: "due_on_delivery", subtotal: 5900, deliveryFee: 250, total: 6150 });
    expect(order.number).toMatch(/^DN-[2-9A-HJ-NP-Z]{8}$/);
    expect(order.items[0]).toMatchObject({ name: "Dark Romance", unitPrice: 2950, lineTotal: 5900 });
    expect(order.customer).toMatchObject({ email: "ayesha@example.com", phone: "+923001234567" });
    expect(stock("dark-romance")).toBe(3);
  });

  it("refuses a total that does not match, whatever the browser claims", async () => {
    await expect(placeOrder(checkout({ expectedTotal: 1 }), null)).rejects.toMatchObject({ status: 409, extra: { code: "total_changed" } });
    expect(orderCount()).toBe(0);
    expect(stock("dark-romance")).toBe(5);
  });

  it("returns the first order when the same request arrives again, even at the same moment", async () => {
    const input = checkout();
    const results = await Promise.all([placeOrder(input, null), placeOrder(input, null), placeOrder(input, null)]);
    expect(new Set(results.map((r) => r.order.number)).size).toBe(1);
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(orderCount()).toBe(1);
    expect(stock("dark-romance")).toBe(3);
  });

  it("never sells more bottles than there are", async () => {
    const attempts = await Promise.allSettled(Array.from({ length: 6 }, () => placeOrder(checkout(), null)));
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(2);
    expect(stock("dark-romance")).toBe(1);
  });

  it("refuses hidden and unknown perfumes", async () => {
    store.write("products/dark-romance", { ...store.docs.get("products/dark-romance")!.data, active: false });
    await expect(placeOrder(checkout(), null)).rejects.toMatchObject({ extra: { code: "bag_changed" } });
    const quote = await quoteCart([{ id: "nothing", quantity: 1 }]);
    expect(quote).toMatchObject({ items: [], total: 0 });
    expect(quote.issues).toHaveLength(1);
  });

  it("refuses online payment until a gateway is connected", async () => {
    await expect(placeOrder(checkout({ paymentMethod: "online" }), null)).rejects.toMatchObject({ status: 400 });
    expect(orderCount()).toBe(0);
  });
});

describe("order status", () => {
  it("moves forward one step at a time and marks cash as paid on delivery", async () => {
    const { order } = await placeOrder(checkout(), null);
    await expect(updateOrderStatus(order.number, "delivered")).rejects.toMatchObject({ status: 409 });
    for (const s of ["confirmed", "processing", "shipped"] as const) await updateOrderStatus(order.number, s);
    const done = await updateOrderStatus(order.number, "delivered");
    expect(done.paymentStatus).toBe("paid");
    expect(done.statusHistory.map((h) => h.status)).toEqual(["pending", "confirmed", "processing", "shipped", "delivered"]);
    await expect(updateOrderStatus(order.number, "cancelled")).rejects.toMatchObject({ status: 409 });
  });

  it("puts stock back exactly once when cancelled", async () => {
    const { order } = await placeOrder(checkout(), null);
    await Promise.all([updateOrderStatus(order.number, "cancelled"), updateOrderStatus(order.number, "cancelled")]);
    expect(stock("dark-romance")).toBe(5);
  });
});

describe("who sees which orders", () => {
  const user = { uid: "u1", email: "ayesha@example.com", emailVerified: false, name: null, isAdmin: false };
  it("shows guest orders only after the email address is verified", async () => {
    await placeOrder(checkout(), null);
    expect(await ordersForUser(user)).toHaveLength(0);
    expect(await ordersForUser({ ...user, emailVerified: true })).toHaveLength(1);
  });
  it("shows an order once when both the account and the email match", async () => {
    await placeOrder(checkout(), user);
    expect(await ordersForUser({ ...user, emailVerified: true })).toHaveLength(1);
  });
});

describe("editing a perfume", () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, needsReview, ...input } = seedProducts[0];
  it("asks for confirmation outside the usual price range", async () => {
    await expect(saveProduct(id, { ...input, price: 9000 }, false)).rejects.toMatchObject({ status: 400 });
    await saveProduct(id, { ...input, price: 9000 }, true);
    expect(store.docs.get(`products/${id}`)!.data).toMatchObject({ price: 9000, needsReview: false });
  });
  it("keeps orders that came in while the form was open", async () => {
    await placeOrder(checkout(), null); // 5 -> 3 while the admin's form still says 5
    await saveProduct(id, { ...input, stock: 15 }, false, 5); // the admin added 10
    expect(stock(id)).toBe(13);
  });
  it("refuses a page address that is already used", async () => {
    await expect(saveProduct(null, { ...input, slug: "flora-bliss" }, false)).rejects.toMatchObject({ status: 409 });
  });
});
