import { z } from "zod";
import { productInputSchema } from "@/lib/schemas";
import { readAllProducts, saveProduct } from "@/server/catalogue";
import { readJson, route } from "@/server/http";

const body = z.object({ product: productInputSchema, priceConfirmed: z.boolean() });

export const GET = route("admin", async () => ({ products: await readAllProducts() }));

export const POST = route("admin", async ({ req }) => {
  const { product, priceConfirmed } = body.parse(await readJson(req));
  return { id: await saveProduct(null, product, priceConfirmed) };
});
