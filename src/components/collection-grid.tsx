"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import type { Product } from "@/lib/schemas";
import { ProductTile } from "./product-tile";

const sorts = {
  featured: ["Our order", (a: Product, b: Product) => a.sort - b.sort],
  low: ["Price, low to high", (a: Product, b: Product) => a.price - b.price || a.sort - b.sort],
  high: ["Price, high to low", (a: Product, b: Product) => b.price - a.price || a.sort - b.sort],
  name: ["Name", (a: Product, b: Product) => a.name.localeCompare(b.name)],
} as const;

export function CollectionGrid({ products }: { products: Product[] }) {
  const [mood, setMood] = useState<string | null>(null);
  const [sort, setSort] = useState<keyof typeof sorts>("featured");
  const moods = [...new Set(products.flatMap((p) => p.moods))].sort();
  const shown = products.filter((p) => !mood || p.moods.includes(mood as Product["moods"][number])).sort(sorts[sort][1]);

  if (!products.length) return <p className="mt-16 text-lg">There are no perfumes on sale right now. Please come back soon.</p>;
  return (
    <>
      <div className="mt-14 flex flex-wrap items-end justify-between gap-6 border-b border-ink/30 pb-4">
        <div role="group" aria-label="Filter by mood" className="flex flex-wrap gap-x-6">
          {[null, ...moods].map((m) => (
            <button key={m ?? "all"} aria-pressed={mood === m} onClick={() => setMood(m)} className="min-h-11 capitalize underline-offset-8 aria-pressed:underline">{m ?? "All moods"}</button>
          ))}
        </div>
        <label className="flex items-center gap-3">Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className="min-h-11 border-b border-ink/50 bg-transparent">
            {Object.entries(sorts).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </div>
      <p className="sr-only" role="status">{shown.length} perfumes shown</p>
      <ul className="mt-10 grid gap-x-7 gap-y-14 sm:grid-cols-2 xl:grid-cols-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p) => (
            <motion.li key={p.id} layout exit={{ opacity: 0 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}><ProductTile product={p} /></motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
