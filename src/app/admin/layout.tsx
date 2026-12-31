import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | DENOVA admin" }, robots: { index: false, follow: false } };

/** The shell hides the tools from non-admins. The real protection is on the server:
 *  every /api/admin route checks the signed "admin" claim in the user's token. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
