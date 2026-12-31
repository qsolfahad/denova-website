import { Timestamp } from "firebase-admin/firestore";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { route } from "@/server/http";
import { toOrder } from "@/server/orders";

const PAGE = 25;

/** Newest first, in pages. ?status=pending filters, ?before=<ISO date> loads the next page. */
export const GET = route("admin", async ({ req }) => {
  const status = req.nextUrl.searchParams.get("status");
  const before = req.nextUrl.searchParams.get("before");
  let query: FirebaseFirestore.Query = db().collection("orders");
  if (ORDER_STATUSES.includes(status as OrderStatus)) query = query.where("status", "==", status);
  query = query.orderBy("createdAt", "desc");
  if (before && !Number.isNaN(Date.parse(before))) query = query.startAfter(Timestamp.fromDate(new Date(before)));
  const snap = await query.limit(PAGE + 1).get();
  return { orders: snap.docs.slice(0, PAGE).map((d) => toOrder(d.data())), more: snap.docs.length > PAGE };
});
