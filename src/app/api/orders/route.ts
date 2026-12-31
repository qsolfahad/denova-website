import { checkoutSchema } from "@/lib/schemas";
import { refreshStore } from "@/server/catalogue";
import { readJson, route } from "@/server/http";
import { placeOrder } from "@/server/orders";
import { rateLimit } from "@/server/rate-limit";

export const POST = route("public", async ({ req, user }) => {
  const input = checkoutSchema.parse(await readJson(req));
  await rateLimit(req, "order", 10, 15);
  const { order, created, redirectUrl } = await placeOrder(input, user);
  if (created) refreshStore(); // stock changed
  return { order, redirectUrl };
});
