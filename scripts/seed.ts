import "./env";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { seedProducts } from "../src/data/products";
import { seedHomepage, seedSettings } from "../src/data/site";

/** Adds the starting catalogue and settings. Never overwrites a document that already exists. */
async function main() {
  const db = getFirestore();
  const docs: [string, Record<string, unknown>][] = [
    ...seedProducts.map(({ id, ...product }): [string, Record<string, unknown>] => [`products/${id}`, product]),
    ["settings/store", seedSettings],
    ["homepage_content/main", seedHomepage],
  ];
  for (const [path, data] of docs) {
    const ref = db.doc(path);
    if ((await ref.get()).exists) {
      console.log(`Kept    ${path} (already there)`);
      continue;
    }
    await ref.create({ ...data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    console.log(`Created ${path}`);
  }
}

main().catch((error) => {
  console.error("Seeding failed:", error.message);
  process.exit(1);
});
