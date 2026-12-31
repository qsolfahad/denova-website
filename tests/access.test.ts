import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { seedProducts } from "@/data/products";
import { FakeFirestore } from "./fake-firestore";

let store = new FakeFirestore();
let configured = true;
const tokens: Record<string, object> = {
  admin: { uid: "a", email: "owner@denova.test", email_verified: true, admin: true },
  buyer: { uid: "b", email: "buyer@denova.test", email_verified: true },
  // "admin" as text is not the signed claim the scripts set.
  fake: { uid: "c", email: "x@denova.test", email_verified: true, admin: "true" },
};
vi.mock("@/server/firebase-admin", () => ({
  db: () => store,
  isBackendConfigured: () => configured,
  adminAuth: () => ({ verifyIdToken: async (t: string) => { if (!tokens[t]) throw new Error("bad token"); return tokens[t]; } }),
}));
vi.mock("next/cache", () => ({ revalidateTag: () => {}, unstable_cache: (fn: unknown) => fn }));

type Route = (req: NextRequest, ctx: { params: Promise<never> }) => Promise<Response>;
const call = async (handler: unknown, method: string, token?: string, body?: unknown, params: object = {}) => {
  const res = await (handler as Route)(
    new NextRequest("http://localhost/api", { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: body ? JSON.stringify(body) : undefined }),
    { params: Promise.resolve(params) as Promise<never> },
  );
  return { status: res.status, body: await res.json() };
};

const files = {
  products: await import("@/app/api/admin/products/route"),
  product: await import("@/app/api/admin/products/[id]/route"),
  orders: await import("@/app/api/admin/orders/route"),
  order: await import("@/app/api/admin/orders/[number]/route"),
  reviews: await import("@/app/api/admin/reviews/route"),
  review: await import("@/app/api/admin/reviews/[id]/route"),
  messages: await import("@/app/api/admin/messages/route"),
  message: await import("@/app/api/admin/messages/[id]/route"),
  store: await import("@/app/api/admin/store/route"),
};
const account = await import("@/app/api/account/route");
const lookup = await import("@/app/api/orders/lookup/route");
const placed = await import("@/app/api/orders/route");
const reviews = await import("@/app/api/reviews/route");

beforeEach(() => {
  configured = true;
  store = new FakeFirestore();
  for (const { id, ...p } of seedProducts) store.write(`products/${id}`, p);
});

const every = Object.entries(files).flatMap(([name, mod]) => Object.entries(mod).filter(([m]) => /^[A-Z]+$/.test(m)).map(([method, handler]) => [`${method} ${name}`, method, handler] as const));

describe("admin API", () => {
  it("covers every admin route", () => expect(every.length).toBeGreaterThanOrEqual(14));
  it.each(every)("%s refuses guests, customers and unsigned roles", async (_, method, handler) => {
    expect((await call(handler, method)).status).toBe(401);
    expect((await call(handler, method, "buyer")).status).toBe(403);
    expect((await call(handler, method, "fake")).status).toBe(403);
    expect((await call(handler, method, "forged")).status).toBe(401);
  });
  it("lets an admin in", async () => expect((await call(files.products.GET, "GET", "admin")).body.products).toHaveLength(4));
  it("can never create a review marked as verified", async () => {
    const review = { productId: "dark-romance", name: "Someone", rating: 5, text: "A long enough review." };
    expect((await call(files.reviews.POST, "POST", "admin", { ...review, kind: "verified" })).status).toBe(400);
    expect((await call(files.reviews.POST, "POST", "admin", { ...review, kind: "shared" })).status).toBe(200);
  });
});

describe("customer API", () => {
  const order = {
    customer: { fullName: "Bilal Ahmed", email: "bilal@example.com", phone: "03211234567", whatsapp: "" },
    shipping: { house: "4", street: "Street 9", area: "F-7", city: "Islamabad", province: "Islamabad Capital Territory", postalCode: "44000", instructions: "" },
    paymentMethod: "cod", items: [{ id: "valle-smoke", quantity: 1 }], expectedTotal: 3200, requestId: "7f0c1a52-6d5e-4b6e-9a55-0d6a3f1b2c4d",
  };

  it("says plainly when the store is not connected", async () => {
    configured = false;
    expect((await call(placed.POST, "POST", undefined, order)).status).toBe(503);
  });
  it("needs a sign-in for account data", async () => expect((await call(account.GET, "GET")).status).toBe(401));
  it("returns readable messages for each wrong field", async () => {
    const res = await call(placed.POST, "POST", undefined, { ...order, customer: { fullName: "", email: "no", phone: "12", whatsapp: "12" }, shipping: { ...order.shipping, postalCode: "1" } });
    expect(res.status).toBe(400);
    expect(res.body.fields).toMatchObject({
      "customer.fullName": "Enter your full name", "customer.email": "Enter a valid email address",
      "customer.phone": expect.stringContaining("0300"), "customer.whatsapp": expect.stringContaining("0300"), "shipping.postalCode": "Postal codes have 5 digits",
    });
  });
  it("opens an order only with the right email, its owner or an admin", async () => {
    const { number } = (await call(placed.POST, "POST", undefined, order)).body.order;
    expect((await call(lookup.POST, "POST", undefined, { number })).status).toBe(404);
    expect((await call(lookup.POST, "POST", undefined, { number, email: "wrong@example.com" })).status).toBe(404);
    expect((await call(lookup.POST, "POST", "buyer", { number })).status).toBe(404);
    expect((await call(lookup.POST, "POST", undefined, { number, email: "Bilal@example.com" })).status).toBe(200);
    expect((await call(lookup.POST, "POST", "admin", { number })).status).toBe(200);
  });
  it("limits how often orders can be sent from one connection", async () => {
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await call(placed.POST, "POST", undefined, order)).status);
    expect(codes.slice(0, 10).every((c) => c === 200)).toBe(true);
    expect(codes.slice(10)).toEqual([429, 429]);
  });
  it("marks a review verified only after a delivered order, and accepts one per perfume", async () => {
    const review = { productId: "valle-smoke", name: "Buyer", rating: 4, text: "Quiet and long lasting on me." };
    expect((await call(reviews.POST, "POST", "buyer", review)).status).toBe(200);
    expect(store.docs.get("reviews/valle-smoke_b")!.data).toMatchObject({ kind: "customer", status: "pending" });
    expect((await call(reviews.POST, "POST", "buyer", review)).status).toBe(409);
    store.write("reviews/valle-smoke_b", null);
    const { number } = (await call(placed.POST, "POST", "buyer", order)).body.order;
    store.write(`orders/${number}`, { ...store.docs.get(`orders/${number}`)!.data, status: "delivered" });
    await call(reviews.POST, "POST", "buyer", review);
    expect(store.docs.get("reviews/valle-smoke_b")!.data.kind).toBe("verified");
  });
});
