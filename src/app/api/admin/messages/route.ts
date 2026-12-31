import { Timestamp } from "firebase-admin/firestore";
import type { Message } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { route } from "@/server/http";

export const GET = route("admin", async () => {
  const snap = await db().collection("messages").orderBy("createdAt", "desc").limit(100).get();
  const messages = snap.docs.map((d) => {
    const { name, email, message, handled, createdAt } = d.data();
    return { id: d.id, name, email, message, handled, createdAt: (createdAt as Timestamp).toDate().toISOString() } satisfies Message;
  });
  return { messages };
});
