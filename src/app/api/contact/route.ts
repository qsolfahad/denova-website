import { Timestamp } from "firebase-admin/firestore";
import { contactSchema } from "@/lib/schemas";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";

export const POST = route("public", async ({ req }) => {
  const { website, ...message } = contactSchema.parse(await readJson(req));
  if (website) return { ok: true }; // a bot filled the hidden field
  await rateLimit(req, "contact", 5, 30);
  await db().collection("messages").add({ ...message, handled: false, createdAt: Timestamp.now() });
});
