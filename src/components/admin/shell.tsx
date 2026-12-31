"use client";
import { ClipboardList, ExternalLink, FlaskConical, House, LogOut, Mail, Settings, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getClientAuth } from "@/lib/firebase-client";
import { AuthForm } from "../auth-form";
import { Logo } from "../brand";
import { useAuth } from "../providers";

const links = [
  { href: "/admin", label: "Overview", Icon: House },
  { href: "/admin/orders", label: "Orders", Icon: ClipboardList },
  { href: "/admin/products", label: "Perfumes", Icon: FlaskConical },
  { href: "/admin/reviews", label: "Reviews", Icon: Star },
  { href: "/admin/messages", label: "Messages", Icon: Mail },
  { href: "/admin/settings", label: "Homepage and settings", Icon: Settings },
];
const signOut = async () => {
  const [auth, sdk] = await Promise.all([getClientAuth(), import("firebase/auth")]);
  await sdk.signOut(auth);
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { status, isAdmin, user } = useAuth();
  const path = usePathname();

  if (status === "loading") return <p role="status" className="p-10">Checking your access…</p>;
  if (!isAdmin)
    return (
      <main className="wrap min-h-svh py-10">
        <Link href="/" aria-label="DENOVA shop"><Logo className="h-6 w-auto" /></Link>
        <div className="mt-20">
          {user ? (
            <div className="max-w-lg space-y-5">
              <h1 className="display-lg">This account isn’t an admin</h1>
              <p>You are signed in as {user.email}. If access was given to you just now, sign out and in again.</p>
              <button className="btn btn-ink" onClick={() => void signOut()}>Sign out</button>
            </div>
          ) : <AuthForm allowRegister={false} />}
        </div>
      </main>
    );

  const item = "flex min-h-11 items-center gap-3 whitespace-nowrap px-3 aria-[current=page]:bg-champagne aria-[current=page]:text-black";
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="bg-black text-ivory lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:p-6">
        <div className="flex items-center justify-between p-4 lg:p-0"><Logo className="h-6 w-auto" /></div>
        <nav aria-label="Admin" className="overflow-x-auto px-2 pb-3 lg:mt-10 lg:overflow-visible lg:p-0">
          <ul className="flex gap-1 lg:block lg:space-y-1">
            {links.map(({ href, label, Icon }) => (
              <li key={href}><Link href={href} className={item} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}><Icon size={18} strokeWidth={1.5} aria-hidden />{label}</Link></li>
            ))}
            <li className="lg:hidden"><button className={item} onClick={() => void signOut()}><LogOut size={18} strokeWidth={1.5} aria-hidden />Sign out</button></li>
          </ul>
        </nav>
        <div className="mt-auto hidden lg:block">
          <Link href="/" className={item}><ExternalLink size={18} strokeWidth={1.5} aria-hidden />View shop</Link>
          <button className={`${item} w-full`} onClick={() => void signOut()}><LogOut size={18} strokeWidth={1.5} aria-hidden />Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 md:p-10 xl:p-14">{children}</main>
    </div>
  );
}
