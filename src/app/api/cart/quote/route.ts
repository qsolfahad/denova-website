import { z } from "zod";
import { cartItemsSchema } from "@/lib/schemas";
import { readJson, route } from "@/server/http";
import { quoteCart } from "@/server/orders";
import { isOnlinePaymentReady } from "@/server/payments";

const body = z.object({ items: cartItemsSchema });

export const POST = route("public", async ({ req }) => {
  const { items } = body.parse(await readJson(req));
  return { quote: await quoteCart(items), onlinePayment: isOnlinePaymentReady() };
});
