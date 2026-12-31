"use client";
import { Banknote, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cart } from "@/lib/cart";
import { formatPkr } from "@/lib/format";
import { MAX_PER_LINE } from "@/lib/pricing";
import { longevityText } from "@/lib/product-text";
import type { Product } from "@/lib/schemas";
import { AddToBag } from "../add-to-bag";
import { useShop } from "../providers";
import { QuantityStepper } from "../quantity-stepper";

export function BuyPanel({ product }: { product: Product }) {
  const { settings } = useShop();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const buttons = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const bar = passed && !atFooter;

  // The mobile bar appears once the main buttons have scrolled away, and makes room for the footer.
  useEffect(() => {
    const main = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting && e.boundingClientRect.top < 0));
    main.observe(buttons.current!);
    const end = new IntersectionObserver(([e]) => setAtFooter(e.isIntersecting));
    const footer = document.querySelector("footer");
    if (footer) end.observe(footer);
    return () => {
      main.disconnect();
      end.disconnect();
    };
  }, []);

  const facts = [
    ["Concentration", product.concentration],
    ["Fragrance family", product.family || "Not published yet"],
    ["Longevity", longevityText(product)],
  ];
  return (
    <>
      <h1 className="display-lg uppercase">{product.name}</h1>
      <p className="mt-3 font-display text-xl">{product.tagline}</p>
      <p className="mt-6 text-2xl">{formatPkr(product.price)} <span className="text-lg">for {product.sizeMl} ml</span></p>
      <p className="mt-6 max-w-prose whitespace-pre-line">{product.description}</p>
      <dl className="mt-7 border-t border-ink/30">
        {facts.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[10rem_1fr] border-b border-ink/30 py-3"><dt>{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
      <div ref={buttons} className="mt-7">
        <div className="flex items-stretch gap-3">
          {product.stock > 0 && <QuantityStepper value={quantity} max={Math.min(product.stock, MAX_PER_LINE)} label={product.name} onChange={setQuantity} />}
          <AddToBag product={product} quantity={quantity} className="btn btn-ink flex-1 px-4!" />
        </div>
        {product.stock > 0 && (
          <button
            className="btn btn-line-ink mt-3 w-full"
            onClick={() => {
              cart.remove(product.id);
              cart.add(product.id, quantity, product.stock);
              router.push("/checkout");
            }}
          >
            Buy now
          </button>
        )}
      </div>
      <ul className="mt-7 space-y-3">
        <li className="flex gap-3">
          <Truck size={21} strokeWidth={1.3} className="mt-1 shrink-0" aria-hidden />
          <span>Delivery is {settings.deliveryFee ? formatPkr(settings.deliveryFee) : "free"}{settings.freeDeliveryOver !== null && settings.deliveryFee > 0 && `, or free from ${formatPkr(settings.freeDeliveryOver)}`}. <Link href="/policies/shipping" className="link">Shipping and returns</Link></span>
        </li>
        <li className="flex gap-3"><Banknote size={21} strokeWidth={1.3} className="mt-1 shrink-0" aria-hidden /><span>Pay in cash when your order arrives.</span></li>
      </ul>

      <div className={`fixed inset-x-0 bottom-0 z-30 grid grid-cols-[1fr_auto] items-center gap-4 bg-ink px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 text-ivory transition-transform duration-500 ease-label lg:hidden ${bar ? "" : "translate-y-full"}`} inert={!bar}>
        <p className="min-w-0"><span className="block truncate font-display text-lg font-bold leading-tight">{product.name}</span>{formatPkr(product.price)}</p>
        <AddToBag product={product} className="btn btn-champagne px-6!" />
      </div>
    </>
  );
}
