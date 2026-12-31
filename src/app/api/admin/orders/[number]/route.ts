import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/schemas";
import { refreshStore } from "@/server/catalogue";
import { db } from "@/server/firebase-admin";
import { ApiError, readJson, route } from "@/server/http";
import { nextStatuses, toOrder, updateOrderStatus } from "@/server/orders";

export const GET = route<{ number: string }>("admin", async ({ params }) => {
  const snap = await db().collection("orders").doc(params.number).get();
  if (!snap.exists) throw new ApiError(404, "This order was not found.");
  const order = toOrder(snap.data()!);
  return { order, next: nextStatuses(order.status) };
});

export const PATCH = route<{ number: string }>("admin", async ({ req, params }) => {
  const { status } = z.object({ status: z.enum(ORDER_STATUSES) }).parse(await readJson(req));
  const order = await updateOrderStatus(params.number, status);
  if (status === "cancelled") refreshStore(); // stock went back
  return { order, next: nextStatuses(order.status) };
});
