import { z } from "zod";
import { productInputSchema } from "@/lib/schemas";
import { refreshStore, saveProduct } from "@/server/catalogue";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";

const body = z.object({ product: productInputSchema, priceConfirmed: z.boolean(), stockSeen: z.number().int().min(0).optional() });

export const PUT = route<{ id: string }>("admin", async ({ req, params }) => {
  const { product, priceConfirmed, stockSeen } = body.parse(await readJson(req));
  return { id: await saveProduct(params.id, product, priceConfirmed, stockSeen) };
});

/** Past orders keep their own copy of the product, so deleting one does not change them. */
export const DELETE = route<{ id: string }>("admin", async ({ params }) => {
  await db().collection("products").doc(params.id).delete();
  refreshStore();
});
