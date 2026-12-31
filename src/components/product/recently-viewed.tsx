"use client";
import { useEffect } from "react";
import { createLocalStore } from "@/lib/local-store";
import { ProductTile } from "../product-tile";
import { useShop } from "../providers";

const recent = createLocalStore<string[]>("denova.recent", [], (raw) => (Array.isArray(raw) ? raw.filter((x) => typeof x === "string").slice(0, 5) : []));

export function RecentlyViewed({ currentId }: { currentId: string }) {
  const { products } = useShop();
  const ids = recent.useValue();
  useEffect(() => recent.update((list) => [currentId, ...list.filter((id) => id !== currentId)].slice(0, 5)), [currentId]);
  const items = ids.filter((id) => id !== currentId).flatMap((id) => products.find((p) => p.id === id) ?? []).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="wrap pb-24 md:pb-32" aria-labelledby="recent-title">
      <h2 id="recent-title" className="display-md mb-9">You looked at these</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-7 lg:grid-cols-4">{items.map((p) => <li key={p.id}><ProductTile product={p} /></li>)}</ul>
    </section>
  );
}
