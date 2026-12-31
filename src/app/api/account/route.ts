import { FieldValue } from "firebase-admin/firestore";
import { profileSchema, type Profile } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";
import { ordersForUser } from "@/server/orders";

export const GET = route("user", async ({ user }) => {
  const [snap, orders] = await Promise.all([db().collection("users").doc(user!.uid).get(), ordersForUser(user!)]);
  const data = snap.data();
  const profile: Profile = {
    fullName: data?.fullName ?? user!.name ?? "",
    phone: data?.phone ?? "",
    addresses: data?.addresses ?? [],
  };
  return { profile, orders };
});

export const PUT = route("user", async ({ req, user }) => {
  const profile = profileSchema.parse(await readJson(req));
  await db()
    .collection("users")
    .doc(user!.uid)
    .set({ ...profile, email: user!.email, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { profile };
});
