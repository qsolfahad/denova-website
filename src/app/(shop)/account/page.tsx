import type { Metadata } from "next";
import { Suspense } from "react";
import { Account } from "@/components/account";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
