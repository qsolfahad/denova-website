import type { Metadata } from "next";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata: Metadata = { title: "Edit perfume" };

/** /admin/products/new creates a perfume, any other id edits one. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEditor id={id === "new" ? null : decodeURIComponent(id)} />;
}
