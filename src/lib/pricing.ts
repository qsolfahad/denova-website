/** One pricing function, shared by the cart (for display) and the order API (for the real charge). */
export type DeliveryRules = { deliveryFee: number; freeDeliveryOver: number | null };
export type PricedLine = { unitPrice: number; quantity: number };

export const MAX_PER_LINE = 10;

export function calculateTotals(lines: PricedLine[], rules: DeliveryRules) {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const free = rules.freeDeliveryOver !== null && subtotal >= rules.freeDeliveryOver;
  const deliveryFee = subtotal === 0 || free ? 0 : rules.deliveryFee;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}
