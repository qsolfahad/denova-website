import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderPage } from "@/components/order-lookup";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!/^DN-[A-Z0-9]{8}$/.test(number)) notFound();
  return <OrderPage number={number} />;
}
