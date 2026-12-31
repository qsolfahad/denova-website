import Image from "next/image";
import Link from "next/link";
import { formatPkr } from "@/lib/format";
import type { Product } from "@/lib/schemas";

export function ProductTile({ product: p, reason }: { product: Product; reason?: string }) {
  const second = p.images[1];
  return (
    <Link href={`/perfume/${p.slug}`} className="group block">
      <span className="relative block aspect-[4/5] overflow-hidden" style={{ background: p.theme.deep }}>
        {p.images[0] && <Image src={p.images[0].url} alt={p.images[0].alt} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-[1.2s] ease-label group-hover:scale-105" />}
        {second && <Image src={second.url} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover opacity-0 transition-opacity duration-700 [@media(hover:hover)]:group-hover:opacity-100" />}
      </span>
      <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-display text-xl font-bold">{p.name}</span>
        <span>{p.stock === 0 ? "Out of stock" : formatPkr(p.price)}</span>
      </span>
      <span className="block text-ink/80">{reason ?? p.tagline}</span>
    </Link>
  );
}
