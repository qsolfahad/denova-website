import type { Metadata } from "next";
import { StoreSettings } from "@/components/admin/store-settings";

export const metadata: Metadata = { title: "Homepage and settings" };

export default function Page() {
  return <StoreSettings />;
}
