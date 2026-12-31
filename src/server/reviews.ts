import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import type { Review } from "@/lib/schemas";
import { db, isBackendConfigured } from "./firebase-admin";

export function toReview(id: string, data: FirebaseFirestore.DocumentData): Review {
  return {
    id,
    productId: data.productId,
    productName: data.productName,
    name: data.name,
    rating: data.rating,
    text: data.text,
    kind: data.kind,
    status: data.status,
    createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
  };
}

/** Published reviews only. A failure here must never take a product page down. */
export async function approvedReviews(): Promise<Review[]> {
  if (!isBackendConfigured()) return [];
  try {
    const snap = await db().collection("reviews").where("status", "==", "approved").orderBy("createdAt", "desc").limit(200).get();
    return snap.docs.map((d) => toReview(d.id, d.data()));
  } catch (error) {
    console.error("[reviews] Could not load reviews", error);
    return [];
  }
}
