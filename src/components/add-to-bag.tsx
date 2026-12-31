"use client";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { cart, useCartItems } from "@/lib/cart";
import { MAX_PER_LINE } from "@/lib/pricing";
import type { Product } from "@/lib/schemas";
import { useShop } from "./providers";

export function AddToBag({ product, quantity = 1, className = "btn btn-champagne" }: { product: Product; quantity?: number; className?: string }) {
  const { setPanel } = useShop();
  const inBag = useCartItems().find((i) => i.id === product.id)?.quantity ?? 0;
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [added]);

  const limit = Math.min(product.stock, MAX_PER_LINE);
  if (product.stock === 0) return <button className={className} disabled>Out of stock</button>;
  if (inBag >= limit)
    return <button className={className} onClick={() => setPanel("bag")}>{limit === MAX_PER_LINE ? `${MAX_PER_LINE} in your bag, the most per order` : "All available bottles are in your bag"}</button>;
  return (
    <button
      className={className}
      onClick={() => {
        cart.add(product.id, quantity, product.stock);
        setAdded(true);
        setPanel("bag");
      }}
    >
      {added ? <><Check size={18} strokeWidth={1.6} aria-hidden /> Added</> : "Add to bag"}
    </button>
  );
}
