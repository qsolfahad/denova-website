import type { Metadata } from "next";
import { ProductList } from "@/components/admin/product-list";

export const metadata: Metadata = { title: "Perfumes" };

export default function Page() {
  return <ProductList />;
}
