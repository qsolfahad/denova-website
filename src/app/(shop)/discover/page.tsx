import type { Metadata } from "next";
import { ScentFinder } from "@/components/scent-finder";

export const metadata: Metadata = {
  title: "Discover your scent",
  description: "Three short questions that match your mood to a DENOVA perfume.",
  alternates: { canonical: "/discover" },
};

export default function DiscoverPage() {
  return <ScentFinder />;
}
