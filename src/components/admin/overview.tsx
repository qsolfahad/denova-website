"use client";
import Link from "next/link";
import { formatPkr } from "@/lib/format";
import type { Homepage, Message, Order, Product, Review, Settings } from "@/lib/schemas";
import { Loading } from "./loading";
import { useLoad } from "./use-load";

/** What still needs a decision before (or after) launch, worked out from the live data. */
function toDo(products: Product[], settings: Settings) {
  const list: { text: string; href: string }[] = [];
  const add = (when: boolean, text: string, href: string) => when && list.push({ text, href });
  for (const p of products.filter((x) => x.active)) {
    const href = `/admin/products/${encodeURIComponent(p.id)}`;
    add(p.needsReview, `${p.name}: confirm the price (${formatPkr(p.price)}) and stock (${p.stock}). They are starting values.`, href);
    const missing = [
      !Object.values(p.notes).flat().length && "notes",
      !p.family && "fragrance family",
      p.performance.longevityMaxHours === null && "longevity",
      (p.performance.projection === null || p.performance.sillage === null) && "projection and sillage",
      (!p.occasions.length || !p.seasons.length) && "occasions and seasons",
    ].filter(Boolean);
    add(missing.length > 0, `${p.name}: add ${missing.join(", ")}.`, href);
    add(p.stock <= 5, `${p.name}: ${p.stock ? `only ${p.stock} left in stock` : "out of stock"}.`, href);
  }
  const s = "/admin/settings";
  add(!settings.phone && !settings.whatsapp && !settings.email, "Add a way for customers to contact you.", s);
  add(!settings.instagram || !settings.tiktok || !settings.facebook, "Add your Instagram, TikTok and Facebook links.", s);
  add(!settings.policies.shipping || !settings.policies.privacy || !settings.policies.terms, "Write your shipping, privacy and terms pages. The drafts have gaps in [brackets].", s);
  return list;
}

export function Overview() {
  const orders = useLoad<{ orders: Order[]; more: boolean }>("/api/admin/orders?status=pending");
  const products = useLoad<{ products: Product[] }>("/api/admin/products");
  const reviews = useLoad<{ reviews: Review[] }>("/api/admin/reviews");
  const messages = useLoad<{ messages: Message[] }>("/api/admin/messages");
  const store = useLoad<{ settings: Settings; homepage: Homepage }>("/api/admin/store");
  const all = [orders, products, reviews, messages, store];
  if (!orders.data || !products.data || !reviews.data || !messages.data || !store.data)
    return <Loading error={all.find((x) => x.error)?.error ?? ""} retry={() => all.forEach((x) => void x.reload())} />;

  const waiting = [
    { label: "Orders to confirm", n: `${orders.data.orders.length}${orders.data.more ? "+" : ""}`, href: "/admin/orders?status=pending" },
    { label: "Reviews to check", n: reviews.data.reviews.filter((r) => r.status === "pending").length, href: "/admin/reviews" },
    { label: "Messages to answer", n: messages.data.messages.filter((m) => !m.handled).length, href: "/admin/messages" },
  ];
  const list = toDo(products.data.products, store.data.settings);
  return (
    <>
      <h1 className="display-md">Overview</h1>
      <ul className="mt-8 grid gap-px bg-ink/25 border border-ink/25 sm:grid-cols-3">
        {waiting.map((w) => <li key={w.label}><Link href={w.href} className="block bg-white p-6 hover:bg-champagne/40"><span className="block text-4xl font-medium">{w.n}</span>{w.label}</Link></li>)}
      </ul>
      <h2 className="mt-14 text-2xl">To finish</h2>
      {list.length ? (
        <ul className="mt-4 divide-y divide-ink/20 border-y border-ink/20">
          {list.map((t) => <li key={t.text}><Link href={t.href} className="flex min-h-12 items-center py-2 hover:underline">{t.text}</Link></li>)}
        </ul>
      ) : <p className="mt-3">Everything is filled in.</p>}
    </>
  );
}
