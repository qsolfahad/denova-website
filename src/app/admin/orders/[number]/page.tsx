import type { Metadata } from "next";
import { OrderEditor } from "@/components/admin/orders";

export const metadata: Metadata = { title: "Order" };

export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  return <OrderEditor number={(await params).number} />;
}
