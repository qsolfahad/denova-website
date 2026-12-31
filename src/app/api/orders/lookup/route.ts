import { orderLookupSchema } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { ApiError, readJson, route } from "@/server/http";
import { toOrder } from "@/server/orders";
import { rateLimit } from "@/server/rate-limit";

/** One lookup for confirmation, tracking and account pages. The order number alone is never enough:
 *  the caller must be its owner, an admin, or know the email address used. */
export const POST = route("public", async ({ req, user }) => {
  const { number, email } = orderLookupSchema.parse(await readJson(req));
  await rateLimit(req, "lookup", 30, 15);
  const snap = await db().collection("orders").doc(number).get();
  const order = snap.exists ? toOrder(snap.data()!) : null;
  const allowed =
    order &&
    (user?.isAdmin ||
      (user && order.userId === user.uid) ||
      (user?.emailVerified && order.customer.email === user.email) ||
      (email && order.customer.email === email));
  // The same answer for "no such order" and "wrong email", so numbers can't be probed.
  if (!order || !allowed) throw new ApiError(404, "No order matches that number and email address.");
  return { order };
});
