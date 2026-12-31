"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navLinks } from "@/data/site";
import { cart } from "@/lib/cart";
import { formatPkr } from "@/lib/format";
import { MAX_PER_LINE } from "@/lib/pricing";
import { Logo } from "./brand";
import { Panel } from "./panel";
import { useBag, useShop } from "./providers";
import { QuantityStepper } from "./quantity-stepper";

export function Drawers() {
  const { panel, setPanel } = useShop();
  const path = usePathname();
  const last = useRef(path);
  const close = () => setPanel(null);

  // Following a link inside a drawer closes it.
  useEffect(() => {
    if (last.current !== path) setPanel(null);
    last.current = path;
  }, [path, setPanel]);

  return (
    <>
      <Panel open={panel === "bag"} onClose={close} label="Bag" side="right" className="bg-ivory text-ink">
        <Bag close={close} />
      </Panel>
      <Panel open={panel === "menu"} onClose={close} label="Menu" side="left" className="bg-black text-ivory">
        <MobileMenu openSearch={() => setPanel("search")} />
      </Panel>
      <Panel open={panel === "search"} onClose={close} label="Search" side="top" className="bg-ivory text-ink">
        <SearchBox />
      </Panel>
    </>
  );
}

function Bag({ close }: { close: () => void }) {
  const { settings } = useShop();
  const { lines, missing, count, subtotal, deliveryFee, total } = useBag();

  if (!lines.length)
    return (
      <div className="flex min-h-full flex-col items-start justify-center gap-6 p-8 md:p-10">
        <h2 className="display-md">Your bag is empty</h2>
        <p className="max-w-xs">Four perfumes, each with a mood of its own. One of them is probably you.</p>
        <Link href="/collection" className="btn btn-ink" onClick={close}>Explore the collection</Link>
        <Link href="/discover" className="link" onClick={close}>Help me choose</Link>
      </div>
    );

  return (
    <>
      <h2 className="px-6 pt-6 text-2xl md:px-8">Your bag ({count})</h2>
      <ul className="flex-1 divide-y divide-ink/15 px-6 md:px-8">
        {lines.map(({ product, quantity }) => (
          <li key={product.id} className="grid grid-cols-[5.5rem_1fr] gap-5 py-6">
            <Link href={`/perfume/${product.slug}`} onClick={close} className="relative aspect-[4/5]" style={{ background: product.theme.deep }}>
              {(product.cutout ?? product.images[0]) && (
                <Image src={product.cutout ?? product.images[0].url} alt="" fill sizes="88px" className="object-contain p-2" />
              )}
            </Link>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between gap-3">
                <Link href={`/perfume/${product.slug}`} onClick={close} className="font-display text-lg font-bold leading-tight">{product.name}</Link>
                <span className="whitespace-nowrap">{formatPkr(product.price * quantity)}</span>
              </div>
              <p className="text-[0.95rem] text-ink/75">{product.sizeMl} ml, {formatPkr(product.price)} each</p>
              {product.stock < quantity && (
                <p role="status" className="text-[0.95rem] text-wine">{product.stock ? `Only ${product.stock} left. Lower the quantity.` : "Out of stock now."}</p>
              )}
              <div className="mt-auto flex items-center justify-between">
                <QuantityStepper value={quantity} max={Math.min(product.stock, MAX_PER_LINE)} label={product.name} onChange={(q) => cart.set(product.id, q, product.stock)} />
                <button className="link min-h-11 text-[0.95rem]" onClick={() => cart.remove(product.id)}>Remove<span className="sr-only"> {product.name}</span></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-0 border-t border-ink/15 bg-ivory p-6 md:px-8">
        {missing.length > 0 && <p className="mb-3 text-[0.95rem]">A perfume in your bag is no longer sold and was left out.</p>}
        <dl className="grid grid-cols-[1fr_auto] gap-y-1.5" aria-live="polite">
          <dt>Subtotal</dt><dd>{formatPkr(subtotal)}</dd>
          <dt>Delivery</dt><dd>{deliveryFee ? formatPkr(deliveryFee) : "Free"}</dd>
          <dt className="pt-2 text-lg font-medium">Total</dt><dd className="pt-2 text-lg font-medium">{formatPkr(total)}</dd>
        </dl>
        {settings.freeDeliveryOver !== null && deliveryFee > 0 && (
          <p className="mt-2 text-[0.95rem] text-ink/75">Delivery is free from {formatPkr(settings.freeDeliveryOver)}.</p>
        )}
        <Link href="/checkout" onClick={close} className="btn btn-ink mt-5 w-full">Go to checkout</Link>
        <button onClick={close} className="link mt-2 min-h-11 w-full">Continue shopping</button>
      </div>
    </>
  );
}

function MobileMenu({ openSearch }: { openSearch: () => void }) {
  return (
    <div className="flex min-h-full flex-col p-8">
      <Logo className="h-6 w-auto self-start" />
      <nav aria-label="Menu" className="my-auto py-10">
        <ul className="space-y-4">
          {navLinks.map((l) => (
            <li key={l.href}><Link href={l.href} className="font-display text-[1.9rem] font-bold leading-tight">{l.label}</Link></li>
          ))}
        </ul>
      </nav>
      <ul className="flex flex-wrap gap-x-7 gap-y-1 border-t border-ivory/25 pt-4">
        <li><button onClick={openSearch} className="min-h-11">Search</button></li>
        <li><Link href="/account" className="inline-flex min-h-11 items-center">Account</Link></li>
        <li><Link href="/track" className="inline-flex min-h-11 items-center">Track an order</Link></li>
      </ul>
    </div>
  );
}

function SearchBox() {
  const { products } = useShop();
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = products.filter((p) => {
    const text = [p.name, p.tagline, p.description, p.family, ...p.moods, ...p.occasions, ...p.seasons, ...Object.values(p.notes).flat()].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
  return (
    <div className="wrap py-14">
      <label htmlFor="search" className="font-display text-xl font-bold">Search perfumes</label>
      <input id="search" data-autofocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, note or mood" autoComplete="off" className="mt-3 w-full border-b border-ink/50 bg-transparent py-3 text-2xl outline-none placeholder:text-ink/50 focus:border-ink md:text-4xl" />
      <p className="sr-only" role="status">{results.length} results</p>
      {results.length ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((p) => (
            <li key={p.id}>
              <Link href={`/perfume/${p.slug}`} className="flex items-center gap-4 lg:block">
                <span className="relative block aspect-[4/5] w-20 lg:w-full" style={{ background: p.theme.deep }}>
                  {(p.cutout ?? p.images[0]) && <Image src={p.cutout ?? p.images[0].url} alt="" fill sizes="(min-width:1024px) 22vw, 80px" className="object-contain p-2 lg:p-8" />}
                </span>
                <span className="block lg:mt-3"><span className="block font-display text-lg font-bold">{p.name}</span>{formatPkr(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8">Nothing matches “{query}”. Try a perfume name, or <Link className="link" href="/discover">let three questions choose for you</Link>.</p>
      )}
    </div>
  );
}
