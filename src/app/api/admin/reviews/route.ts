import { Timestamp } from "firebase-admin/firestore";
import { adminReviewSchema } from "@/lib/schemas";
import { refreshStore } from "@/server/catalogue";
import { db } from "@/server/firebase-admin";
import { ApiError, readJson, route } from "@/server/http";
import { toReview } from "@/server/reviews";

export const GET = route("admin", async () => {
  const snap = await db().collection("reviews").orderBy("createdAt", "desc").limit(200).get();
  return { reviews: snap.docs.map((d) => toReview(d.id, d.data())) };
});

/** Admin-added testimonials can only be "shared" or "sample". They can never be marked verified. */
export const POST = route("admin", async ({ req }) => {
  const input = adminReviewSchema.parse(await readJson(req));
  const product = await db().collection("products").doc(input.productId).get();
  if (!product.exists) throw new ApiError(404, "This perfume no longer exists.");
  await db()
    .collection("reviews")
    .add({ ...input, productName: product.data()!.name, userId: null, status: "approved", createdAt: Timestamp.now() });
  refreshStore();
});
