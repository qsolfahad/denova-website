import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { revalidateTag, unstable_cache } from "next/cache";
import { seedProducts } from "@/data/products";
import { seedHomepage, seedSettings } from "@/data/site";
import {
  homepageSchema,
  PRICE_RANGE,
  productInputSchema,
  settingsSchema,
  type Homepage,
  type Product,
  type ProductInput,
  type Settings,
} from "@/lib/schemas";
import { db, isBackendConfigured } from "./firebase-admin";
import { ApiError } from "./http";

const TAG = "store";
/** Makes storefront pages pick up an admin change on their next visit. */
export const refreshStore = () => revalidateTag(TAG, { expire: 0 });

export function toProduct(id: string, data: FirebaseFirestore.DocumentData): Product {
  return { ...productInputSchema.parse(data), id, needsReview: data.needsReview === true };
}

/** Reads all products straight from Firestore. A damaged document is skipped, not fatal. */
export async function readAllProducts(): Promise<Product[]> {
  const snap = await db().collection("products").get();
  const products: Product[] = [];
  for (const doc of snap.docs) {
    try {
      products.push(toProduct(doc.id, doc.data()));
    } catch (error) {
      console.error(`[catalogue] Product ${doc.id} has invalid data and was skipped`, error);
    }
  }
  return products.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
}

export type Store = { products: Product[]; settings: Settings; homepage: Homepage };

export async function readSettings(): Promise<Settings> {
  const snap = await db().doc("settings/store").get();
  return settingsSchema.parse({ ...seedSettings, ...snap.data() });
}
export async function readHomepage(): Promise<Homepage> {
  const snap = await db().doc("homepage_content/main").get();
  return homepageSchema.parse({ ...seedHomepage, ...snap.data() });
}

const cachedStore = unstable_cache(
  async (): Promise<Store> => {
    const [products, settings, homepage] = await Promise.all([readAllProducts(), readSettings(), readHomepage()]);
    return { products: products.filter((p) => p.active), settings, homepage };
  },
  ["store-v1"],
  { tags: [TAG], revalidate: 300 },
);

/** Everything the storefront needs. Without Firebase it serves the starting catalogue for browsing. */
export async function getStore(): Promise<Store & { live: boolean }> {
  if (!isBackendConfigured())
    return { products: seedProducts, settings: seedSettings, homepage: seedHomepage, live: false };
  return { ...(await cachedStore()), live: true };
}

export function pickFeatured(products: Product[], homepage: Homepage): Product[] {
  if (homepage.featuredIds.length)
    return homepage.featuredIds.flatMap((id) => products.find((p) => p.id === id) ?? []);
  return products.filter((p) => p.featured);
}

/* ---------- Admin writes ---------- */
function checkPrice(input: ProductInput, confirmed: boolean) {
  if (!confirmed && (input.price < PRICE_RANGE.min || input.price > PRICE_RANGE.max))
    throw new ApiError(400, "Check the highlighted fields.", {
      fields: { price: `Outside PKR ${PRICE_RANGE.min}–${PRICE_RANGE.max}. Tick the box below the price to confirm.` },
    });
}

/** Creates (id = null) or updates a product. The slug check and the write share a transaction. */
export async function saveProduct(
  id: string | null,
  input: ProductInput,
  priceConfirmed: boolean,
  /** Stock when the form was opened. Orders placed since then are kept: only the admin's change is applied. */
  stockSeen?: number,
): Promise<string> {
  checkPrice(input, priceConfirmed);
  const products = db().collection("products");
  const ref = products.doc(id ?? input.slug);
  await db().runTransaction(async (tx) => {
    const [current, sameSlug] = await Promise.all([tx.get(ref), tx.get(products.where("slug", "==", input.slug))]);
    if (id && !current.exists) throw new ApiError(404, "This perfume no longer exists.");
    if ((!id && current.exists) || sameSlug.docs.some((d) => d.id !== ref.id))
      throw new ApiError(409, "Check the highlighted fields.", { fields: { slug: "Another perfume already uses this address" } });
    const stock =
      current.exists && stockSeen !== undefined
        ? Math.max(0, (current.data()!.stock as number) + input.stock - stockSeen)
        : input.stock;
    tx.set(
      ref,
      {
        ...input,
        stock,
        needsReview: false,
        updatedAt: FieldValue.serverTimestamp(),
        ...(id ? {} : { createdAt: FieldValue.serverTimestamp() }),
      },
      { merge: true },
    );
  });
  refreshStore();
  return ref.id;
}
