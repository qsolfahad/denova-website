import { Timestamp } from "firebase-admin/firestore";
import { reviewInputSchema } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { ApiError, readJson, route } from "@/server/http";
import { ordersForUser } from "@/server/orders";
import { rateLimit } from "@/server/rate-limit";

/** Signed-in customers can review a perfume once. Reviews wait for approval in the admin. */
export const POST = route("user", async ({ req, user }) => {
  const input = reviewInputSchema.parse(await readJson(req));
  await rateLimit(req, "review", 10, 60);
  const product = await db().collection("products").doc(input.productId).get();
  if (!product.exists) throw new ApiError(404, "This perfume no longer exists.");
  const orders = await ordersForUser(user!);
  const bought = orders.some((o) => o.status === "delivered" && o.items.some((i) => i.productId === input.productId));
  try {
    await db().collection("reviews").doc(`${input.productId}_${user!.uid}`).create({
      ...input,
      productName: product.data()!.name,
      userId: user!.uid,
      kind: bought ? "verified" : "customer",
      status: "pending",
      createdAt: Timestamp.now(),
    });
  } catch (error) {
    if ((error as { code?: number }).code === 6) throw new ApiError(409, "You have already reviewed this perfume.");
    throw error;
  }
});
