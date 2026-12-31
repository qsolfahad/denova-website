import type { Metadata } from "next";
import { ReviewManager } from "@/components/admin/reviews";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return <ReviewManager />;
}
