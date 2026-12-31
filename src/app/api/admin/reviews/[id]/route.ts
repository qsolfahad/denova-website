import { z } from "zod";
import { refreshStore } from "@/server/catalogue";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";

export const PATCH = route<{ id: string }>("admin", async ({ req, params }) => {
  const { status } = z.object({ status: z.enum(["approved", "hidden"]) }).parse(await readJson(req));
  await db().collection("reviews").doc(params.id).update({ status });
  refreshStore();
});

export const DELETE = route<{ id: string }>("admin", async ({ params }) => {
  await db().collection("reviews").doc(params.id).delete();
  refreshStore();
});
