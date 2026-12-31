import type { Metadata } from "next";
import { TrackOrder } from "@/components/order-lookup";

export const metadata: Metadata = { title: "Track an order", robots: { index: false } };

export default function TrackPage() {
  return <TrackOrder />;
}
