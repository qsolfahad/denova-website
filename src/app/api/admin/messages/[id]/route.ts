import { z } from "zod";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";

export const PATCH = route<{ id: string }>("admin", async ({ req, params }) => {
  const { handled } = z.object({ handled: z.boolean() }).parse(await readJson(req));
  await db().collection("messages").doc(params.id).update({ handled });
});
