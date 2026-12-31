import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";
import { db } from "./firebase-admin";
import { ApiError } from "./http";

/**
 * Fixed-window limit kept in Firestore so it holds across server instances.
 * The visitor's address is hashed, never stored as is. Old counters are removed
 * by the TTL policy in firestore.indexes.json.
 */
export async function rateLimit(req: NextRequest, action: string, limit: number, windowMinutes: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const windowMs = windowMinutes * 60_000;
  const slot = Math.floor(Date.now() / windowMs);
  const id = createHash("sha256").update(`${action}|${ip}|${slot}`).digest("hex");
  const ref = db().collection("rate_limits").doc(id);
  const allowed = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const count = (snap.data()?.count as number | undefined) ?? 0;
    if (count >= limit) return false;
    tx.set(ref, { count: count + 1, expiresAt: Timestamp.fromMillis((slot + 2) * windowMs) });
    return true;
  });
  if (!allowed) throw new ApiError(429, "Too many attempts from your connection. Wait a few minutes and try again.");
}
