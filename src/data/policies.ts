/** Default policy text, shown until you write your own in Admin > Store settings.
 *  It describes what this website does. Business decisions are marked in [brackets]. */
export const policies = {
  shipping: {
    title: "Shipping and returns",
    body: `DELIVERY
We deliver within Pakistan. The delivery charge is added in your bag and shown before you place an order.

DELIVERY TIME
[DENOVA to confirm: usual delivery time in major cities and elsewhere.]

TRACKING
Use your order number and email address on the Track an order page to see where your order is.

RETURNS AND EXCHANGES
[DENOVA to confirm: how many days customers have, whether opened bottles are accepted, and who pays for return delivery.]

DAMAGED OR WRONG ITEMS
[DENOVA to confirm: how to report a problem and how it is put right.]`,
  },
  privacy: {
    title: "Privacy policy",
    body: `WHAT WE COLLECT
When you order, we store your name, email address, phone number, optional WhatsApp number, delivery address and what you bought. If you create an account, we also store your sign-in email and any addresses you save. If you write to us, we store your message.

WHY WE USE IT
To take, deliver and support your order, to show you your order history, and to answer you.

WHERE IT IS KEPT
Data is stored with Google Firebase. Only you and authorised DENOVA staff can see your orders. We share delivery details with the courier who brings your order.

ON YOUR DEVICE
Your bag and recently viewed perfumes are kept in your own browser. This website does not use advertising cookies.

YOUR CHOICES
[DENOVA to confirm: how customers can ask to see, correct or delete their data, and how long records are kept.]`,
  },
  terms: {
    title: "Terms and conditions",
    body: `ORDERS
Your order is a request to buy. It is accepted when its status changes to Confirmed. If we can’t fulfil it, we will cancel it and you will not be charged.

PRICES
Prices are in Pakistani rupees. The total at checkout includes the delivery charge.

PAYMENT
Orders are paid in cash on delivery unless another method is offered at checkout.

PERFORMANCE ESTIMATES
Longevity, projection and sillage are estimates. They vary with skin, weather and how much you apply, and are not a guarantee.

USING PERFUME SAFELY
Perfume is flammable and for external use only. Keep it away from heat, flames and children. If you have sensitive skin, test a small area first.

BUSINESS DETAILS
[DENOVA to add: registered business name, address and governing law.]`,
  },
} as const;
export type PolicyKey = keyof typeof policies;
