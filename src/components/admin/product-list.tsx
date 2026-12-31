"use client";
import Image from "next/image";
import Link from "next/link";
import { formatPkr } from "@/lib/format";
import type { Product } from "@/lib/schemas";
import { Loading } from "./loading";
import { useLoad } from "./use-load";

export function ProductList() {
  const { data, error, reload } = useLoad<{ products: Product[] }>("/api/admin/products");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display-md">Perfumes</h1>
        <Link href="/admin/products/new" className="btn btn-ink">Add a perfume</Link>
      </div>
      <div className="mt-8">
        {!data ? <Loading error={error} retry={reload} /> : !data.products.length ? (
          <p>No perfumes yet. Add one here, or run <code>npm run seed</code> to load the starting four.</p>
        ) : (
          <div className="overflow-x-auto bg-white">
            <table className="w-full min-w-[42rem] text-left">
              <thead className="border-b border-ink/40"><tr>{["Perfume", "Price", "Stock", "In shop", "On homepage"].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-ink/15">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className="p-3 font-normal"><Link href={`/admin/products/${encodeURIComponent(p.id)}`} className="flex items-center gap-4"><span className="relative block h-16 w-12 shrink-0 bg-ivory">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover" />}</span><span className="link">{p.name}</span></Link></th>
                    <td className="p-4">{formatPkr(p.price)}</td><td className={`p-4 ${p.stock <= 5 ? "font-medium text-wine" : ""}`}>{p.stock}</td><td className="p-4">{p.active ? "Yes" : "Hidden"}</td><td className="p-4">{p.featured ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
