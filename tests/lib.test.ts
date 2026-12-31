import { describe, expect, it } from "vitest";
import { seedProducts } from "@/data/products";
import { seedHomepage, seedSettings } from "@/data/site";
import { normalisePkMobile, slugify } from "@/lib/format";
import { calculateTotals } from "@/lib/pricing";
import { homepageSchema, PRICE_RANGE, productInputSchema, settingsSchema } from "@/lib/schemas";

describe("totals", () => {
  const lines = [{ unitPrice: 2950, quantity: 2 }, { unitPrice: 3200, quantity: 1 }];
  it("adds lines and delivery", () => expect(calculateTotals(lines, { deliveryFee: 250, freeDeliveryOver: null })).toEqual({ subtotal: 9100, deliveryFee: 250, total: 9350 }));
  it("makes delivery free from the threshold, inclusive", () => expect(calculateTotals(lines, { deliveryFee: 250, freeDeliveryOver: 9100 }).total).toBe(9100));
  it("charges nothing for an empty bag", () => expect(calculateTotals([], { deliveryFee: 250, freeDeliveryOver: null }).total).toBe(0));
});

describe("Pakistani mobile numbers", () => {
  it.each(["03001234567", "0300-1234567", "+92 300 1234567", "0092 300 1234567", "923001234567", "3001234567"])("accepts %s", (n) => expect(normalisePkMobile(n)).toBe("+923001234567"));
  it.each(["", "0421234567", "0300123456", "030012345678", "+44 7700 900123"])("refuses %s", (n) => expect(normalisePkMobile(n)).toBeNull());
});

describe("starting data", () => {
  it("is valid, inside the price range, and makes no claims about scent", () => {
    for (const p of seedProducts) {
      productInputSchema.parse(p);
      expect(p.price).toBeGreaterThanOrEqual(PRICE_RANGE.min);
      expect(p.price).toBeLessThanOrEqual(PRICE_RANGE.max);
      expect(Object.values(p.notes).flat()).toEqual([]);
      expect(p.performance.longevityMaxHours).toBeNull();
    }
    settingsSchema.parse(seedSettings);
    homepageSchema.parse(seedHomepage);
  });
  it("makes tidy page addresses", () => expect(slugify("  Été d’Or & Oud ")).toBe("ete-d-or-oud"));
});
