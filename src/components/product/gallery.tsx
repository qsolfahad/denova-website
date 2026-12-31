"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/lib/schemas";
import { Film } from "../film";

export function Gallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const slides = [
    ...product.images.map((i) => ({ type: "image" as const, thumb: i.url, ...i })),
    ...product.videos.map((v) => ({ type: "video" as const, thumb: v.poster ?? product.images[0]?.url ?? null, url: v.url, poster: v.poster, alt: `${product.name} film` })),
  ];
  const slide = slides[Math.min(index, slides.length - 1)];
  if (!slide) return <div className="grid aspect-[4/5] place-items-center text-ivory" style={{ background: product.theme.deep }}>Photographs coming soon</div>;

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden" style={{ background: product.theme.deep }}>
        <AnimatePresence initial={false}>
          <motion.div key={slide.url} className="absolute inset-0" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ opacity: 0.999 }} transition={{ duration: 0.75, ease: [0.22, 0.8, 0.24, 1] }}>
            {slide.type === "image" ? (
              <Image src={slide.url} alt={slide.alt || product.name} fill quality={85} preload={index === 0} sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" />
            ) : (
              <Film sources={[{ url: slide.url }]} poster={slide.poster} alt={slide.alt} sizes="(min-width:1024px) 55vw, 100vw" />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {slides.length > 1 && (
        <ul className="mt-3 flex gap-3 overflow-x-auto p-1 max-lg:px-5">
          {slides.map((s, i) => (
            <li key={s.url} className="shrink-0">
              <button onClick={() => setIndex(i)} aria-label={s.type === "video" ? "Show the film" : `Show photo ${i + 1}: ${s.alt}`} aria-pressed={i === index}
                className={clsx("relative block h-24 w-[4.8rem] overflow-hidden transition-opacity", i === index ? "outline outline-2 outline-offset-2 outline-ink" : "opacity-75 hover:opacity-100")}>
                {s.thumb && <Image src={s.thumb} alt="" fill sizes="77px" className="object-cover" />}
                {s.type === "video" && <span className="absolute inset-0 grid place-items-center bg-black/35 text-ivory"><Play size={20} strokeWidth={1.5} /></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
