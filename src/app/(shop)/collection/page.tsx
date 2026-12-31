import type { Metadata } from "next";
import { CollectionGrid } from "@/components/collection-grid";
import { getStore } from "@/server/catalogue";

export const metadata: Metadata = {
  title: "The collection",
  description: "Every DENOVA perfume: extrait de parfum in 50 ml bottles, delivered across Pakistan.",
  alternates: { canonical: "/collection" },
};

export default async function CollectionPage() {
  const { products } = await getStore();
  return (
    <div className="wrap pb-28 pt-32 md:pt-40">
      <h1 className="display-xl">The collection</h1>
      <p className="mt-6 max-w-lg text-lg">Each perfume has its own colour, its own bottle and one clear mood. Start with the one you keep looking at.</p>
      <CollectionGrid products={products} />
    </div>
  );
}
