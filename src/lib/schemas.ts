import { z } from "zod";
import { normalisePkMobile } from "./format";
import { MAX_PER_LINE } from "./pricing";

/* ---------- Shared option lists ---------- */
export const OCCASIONS = ["Daily wear", "Office", "Evening", "Party", "Special occasions"] as const;
export const SEASONS = ["Spring", "Summer", "Winter", "All seasons"] as const;
export const MOODS = ["magnetic", "warm", "tender", "calm", "bold", "luminous", "romantic", "cool"] as const;
export const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Gilgit-Baltistan",
  "Azad Jammu and Kashmir",
] as const;
export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export const PRICE_RANGE = { min: 2500, max: 3500 } as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const text = (max: number) => z.string().trim().max(max);
const requiredText = (label: string, max: number) => text(max).min(1, `Enter ${label}`);
const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #C4121A");
/** Site path (/media/...) or an https URL. Local http is allowed for the Storage emulator only. */
const mediaUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => /^\/(?!\/)/.test(v) || /^https:\/\//.test(v) || /^http:\/\/127\.0\.0\.1:9199\//.test(v), "Use an uploaded file or an https link");

/* ---------- Products ---------- */
export const productInputSchema = z.object({
  name: requiredText("a name", 80),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  tagline: text(140),
  description: text(1500),
  price: z.number().int("Use whole rupees").positive("Enter a price"),
  concentration: text(60),
  sizeMl: z.number().int().positive().max(1000),
  family: text(60),
  notes: z.object({ top: z.array(text(40)).max(12), heart: z.array(text(40)).max(12), base: z.array(text(40)).max(12) }),
  performance: z
    .object({
      longevityMinHours: z.number().min(0).max(48).nullable(),
      longevityMaxHours: z.number().min(0).max(48).nullable(),
      projection: z.number().int().min(1).max(5).nullable(),
      sillage: z.number().int().min(1).max(5).nullable(),
    })
    .refine(
      (p) => (p.longevityMinHours === null) === (p.longevityMaxHours === null),
      { message: "Fill in both longevity values, or neither", path: ["longevityMaxHours"] },
    )
    .refine((p) => (p.longevityMinHours ?? 0) <= (p.longevityMaxHours ?? 0), {
      message: "The longest time must be at least the shortest",
      path: ["longevityMaxHours"],
    }),
  occasions: z.array(z.enum(OCCASIONS)),
  seasons: z.array(z.enum(SEASONS)),
  moods: z.array(z.enum(MOODS)),
  images: z.array(z.object({ url: mediaUrl, alt: text(160) })).max(12),
  cutout: mediaUrl.nullable(),
  videos: z.array(z.object({ url: mediaUrl, poster: mediaUrl.nullable() })).max(4),
  theme: z.object({ glow: colour, deep: colour }),
  stock: z.number().int().min(0).max(100000),
  featured: z.boolean(),
  active: z.boolean(),
  sort: z.number().int().min(0).max(9999),
});
export type ProductInput = z.infer<typeof productInputSchema>;
export type Product = ProductInput & {
  id: string;
  /** True while price and stock are still the starting values from the seed file. */
  needsReview: boolean;
};

/* ---------- Settings and homepage ---------- */
const link = z.union([z.literal(""), z.string().trim().url("Use a full link starting with https://").startsWith("https://")]);
export const settingsSchema = z.object({
  deliveryFee: z.number().int().min(0).max(10000),
  freeDeliveryOver: z.number().int().positive().nullable(),
  deliveryNote: text(300),
  email: z.union([z.literal(""), z.email("Enter a valid email")]),
  phone: text(30),
  whatsapp: z
    .string()
    .trim()
    .refine((v) => v === "" || normalisePkMobile(v) !== null, "Enter a Pakistani mobile number"),
  address: text(200),
  instagram: link,
  tiktok: link,
  facebook: link,
  policies: z.object({ privacy: text(20000), terms: text(20000), shipping: text(20000) }),
});
export type Settings = z.infer<typeof settingsSchema>;

export const homepageSchema = z.object({
  heroHeadline: requiredText("a headline", 80),
  heroText: text(200),
  heroVideo: mediaUrl.nullable(),
  heroVideoMobile: mediaUrl.nullable(),
  heroPoster: mediaUrl,
  heroPosterMobile: mediaUrl,
  /** Product ids in display order. Empty means "every product marked featured". */
  featuredIds: z.array(z.string().max(80)).max(12),
});
export type Homepage = z.infer<typeof homepageSchema>;

/* ---------- Cart and checkout ---------- */
export const cartItemsSchema = z
  .array(z.object({ id: z.string().min(1).max(80).regex(/^[^/]+$/), quantity: z.number().int().min(1).max(MAX_PER_LINE) }))
  .min(1, "Your bag is empty")
  .max(20)
  .refine((items) => new Set(items.map((i) => i.id)).size === items.length, "The bag lists a perfume twice");
export type CartItems = z.infer<typeof cartItemsSchema>;

const pkMobile = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const phone = normalisePkMobile(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter a Pakistani mobile number, like 0300 1234567" });
      return z.NEVER;
    }
    return phone;
  });

export const addressSchema = z.object({
  house: requiredText("your house or building number", 80),
  street: requiredText("your street address", 160),
  area: requiredText("your area", 100),
  city: requiredText("your city", 80),
  province: z.enum(PROVINCES, "Choose your province"),
  postalCode: z.union([z.literal(""), z.string().trim().regex(/^\d{5}$/, "Postal codes have 5 digits")]),
});
export type Address = z.infer<typeof addressSchema>;

export const customerSchema = z.object({
  fullName: requiredText("your full name", 100).min(3, "Enter your full name"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  phone: pkMobile,
  whatsapp: z.union([z.literal(""), pkMobile]),
});
export const paymentMethodSchema = z.enum(["cod", "online"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const checkoutSchema = z.object({
  customer: customerSchema,
  shipping: addressSchema.extend({ instructions: text(400) }),
  paymentMethod: paymentMethodSchema,
  items: cartItemsSchema,
  /** The total the customer saw. The server refuses the order if its own total differs. */
  expectedTotal: z.number().int().min(0),
  /** Created once per checkout attempt so a double click or retry can never create two orders. */
  requestId: z.uuid(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  sizeMl: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};
export type PaymentStatus = "due_on_delivery" | "awaiting_payment" | "paid" | "failed" | "refunded" | "not_collected";
export type Order = {
  number: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string }[];
  customer: z.infer<typeof customerSchema>;
  shipping: CheckoutInput["shipping"];
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: "PKR";
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  userId: string | null;
  createdAt: string;
};

export const orderLookupSchema = z.object({
  number: z.string().trim().toUpperCase().regex(/^DN-[A-Z0-9]{8}$/, "Order numbers look like DN-7K2M9QXA"),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"))]).optional(),
});

/* ---------- Reviews, messages, account ---------- */
export const reviewInputSchema = z.object({
  productId: z.string().min(1).max(80).regex(/^[^/]+$/),
  name: requiredText("your name", 60),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  text: text(1000).min(10, "Write at least a sentence"),
});
/** verified: account has a delivered order for it. customer: signed in, not matched to an order.
 *  shared: sent to DENOVA elsewhere and added by an admin. sample: demo content, always labelled. */
export const REVIEW_KINDS = ["verified", "customer", "shared", "sample"] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];
export type Review = z.infer<typeof reviewInputSchema> & {
  id: string;
  productName: string;
  kind: ReviewKind;
  status: "pending" | "approved" | "hidden";
  createdAt: string;
};
export const adminReviewSchema = reviewInputSchema.extend({ kind: z.enum(["shared", "sample"]) });

export const contactSchema = z.object({
  name: requiredText("your name", 100),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  message: text(2000).min(10, "Write a little more so we can help"),
  /** Hidden field. People leave it empty; bots fill it in. */
  website: z.string().max(200).optional(),
});
export type Message = { id: string; name: string; email: string; message: string; handled: boolean; createdAt: string };

export const profileSchema = z.object({
  fullName: text(100),
  phone: z.union([z.literal(""), pkMobile]),
  addresses: z.array(addressSchema.extend({ label: requiredText("a label, like Home", 40) })).max(5),
});
export type Profile = z.infer<typeof profileSchema>;

/** Turns a Zod error into { "customer.email": "message" } for showing beside fields. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key in out) continue;
    // For "empty or valid" fields, the useful message belongs to the last alternative.
    const inner = issue.code === "invalid_union" ? issue.errors.at(-1)?.[0]?.message : undefined;
    out[key] = inner ?? issue.message;
  }
  return out;
}
