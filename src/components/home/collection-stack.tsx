"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { formatPkr } from "@/lib/format";
import { gsap, useGSAP, WIDE_MOTION_OK } from "@/lib/gsap";
import { longevityText } from "@/lib/product-text";
import type { Product } from "@/lib/schemas";
import { AddToBag } from "../add-to-bag";

/** Each perfume gets a full screen in the colours of its own label. On wide screens the panels stack like cards. */
export function CollectionStack({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(WIDE_MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-panel]").forEach((panel) => {
          const q = gsap.utils.selector(panel);
          gsap.fromTo(q("[data-bottle]"), { yPercent: 16, scale: 0.92 }, { yPercent: 0, scale: 1, ease: "none", scrollTrigger: { trigger: panel, start: "top 90%", end: "top top", scrub: 0.5 } });
          gsap.fromTo(q("[data-name]"), { xPercent: 7 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: panel, start: "top 90%", end: "top top", scrub: 0.5 } });
        });
      });
    },
    { scope: root, dependencies: [products.length] },
  );

  return (
    <section ref={root} id="collection" data-nav="/collection" aria-label="The collection" className="bg-black text-ivory">
      <h2 className="sr-only">The DENOVA collection</h2>
      {products.map((p) => {
        const facts = [
          ["Strength", p.concentration],
          ["Size", `${p.sizeMl} ml`],
          ["Family", p.family],
          ["Longevity", longevityText(p)],
        ].filter(([, v]) => v);
        const picture = p.cutout ?? p.images[0]?.url;
        return (
          <article
            key={p.id}
            data-panel
            aria-labelledby={`panel-${p.id}`}
            className="group relative flex flex-col overflow-hidden lg:sticky lg:top-0 lg:h-svh lg:min-h-[40rem]"
            style={{ background: `radial-gradient(60rem 42rem at 50% 46%, ${p.theme.glow}, ${p.theme.deep} 72%)` }}
          >
            <h3 id={`panel-${p.id}`} data-name className="pointer-events-none whitespace-nowrap pt-24 text-center font-display font-bold uppercase leading-[0.8] tracking-tight text-[length:var(--name)] lg:absolute lg:inset-x-0 lg:top-[17%] lg:pt-0" style={{ "--name": `${Math.min(12.2, 132 / p.name.length).toFixed(2)}vw` } as React.CSSProperties}>{p.name}</h3>
            <Link href={`/perfume/${p.slug}`} tabIndex={-1} aria-hidden="true" data-bottle className="relative mx-auto -mt-[3vw] block h-[58svh] w-full max-w-[34rem] lg:absolute lg:inset-x-0 lg:bottom-[9%] lg:mt-0 lg:h-[64%]">
              {picture && (
                <Image src={picture} alt="" fill sizes="(min-width:1024px) 34rem, 90vw" className={`transition-transform duration-[1.2s] ease-label group-hover:scale-[1.035] ${p.cutout ? "object-contain drop-shadow-[0_2.5rem_2.5rem_rgb(0_0_0/0.45)]" : "label-shape object-cover"}`} />
              )}
            </Link>
            <div className="wrap relative mt-8 grid gap-8 pb-16 lg:mt-auto lg:grid-cols-[19rem_1fr_19rem] lg:items-end lg:pb-14">
              <div>
                <p className="font-display text-2xl font-bold">{p.tagline}</p>
                <p className="mt-3 line-clamp-4 text-ivory/90">{p.description}</p>
              </div>
              <div className="lg:col-start-3">
                <p className="text-2xl">{formatPkr(p.price)}</p>
                <dl className="mt-3 grid grid-cols-[6rem_1fr] gap-y-1 border-t border-ivory/35 pt-3">
                  {facts.map(([k, v]) => <div key={k} className="contents"><dt className="text-ivory/85">{k}</dt><dd>{v}</dd></div>)}
                </dl>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <AddToBag product={p} className="btn btn-champagne px-3!" />
                  <Link href={`/perfume/${p.slug}`} className="btn btn-line-ivory px-3!">View details<span className="sr-only"> of {p.name}</span></Link>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
