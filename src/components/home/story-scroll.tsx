"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP, WIDE_MOTION_OK } from "@/lib/gsap";
import type { Product } from "@/lib/schemas";

const chapters = [
  { title: "Personality", text: "Some people fill a doorway. Others you notice a moment after they sit down. What you wear should know which one you are." },
  { title: "Confidence", text: "You put it on last, just before the door. It is the one part of getting ready that nobody sees and everybody meets." },
  { title: "Memory", text: "Scent sits close to memory. One trace of it on a scarf and a whole evening comes back, in order." },
  { title: "Presence", text: "A room keeps a little of you after you leave it. That is the part people ask about." },
];

/** On wide screens the picture stays put and changes as each chapter passes. On small ones they stack. */
export function StoryScroll({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  const pictures = products.flatMap((p) => p.images[2] ?? p.images[0] ?? []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from("[data-headline] > span > span", {
          yPercent: 105, duration: 1.1, ease: "power3.out", stagger: 0.12,
          scrollTrigger: { trigger: "[data-headline]", start: "top 82%" },
        });
      });
      mm.add(WIDE_MOTION_OK, () => {
        const frames = gsap.utils.toArray<HTMLElement>("[data-frame]");
        const texts = gsap.utils.toArray<HTMLElement>("[data-chapter]");
        texts.forEach((chapter, i) => {
          gsap.fromTo(chapter, { opacity: 0.16 }, {
            opacity: 1, ease: "none",
            scrollTrigger: { trigger: chapter, start: "top 72%", end: "top 48%", scrub: true },
          });
          if (i < texts.length - 1)
            gsap.to(chapter, { opacity: 0.16, ease: "none", immediateRender: false, scrollTrigger: { trigger: chapter, start: "bottom 48%", end: "bottom 26%", scrub: true } });
          if (i === 0) return;
          gsap.timeline({ scrollTrigger: { trigger: chapter, start: "top 88%", end: "top 42%", scrub: 0.4 } })
            .fromTo(frames[i], { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none" }, 0)
            .fromTo(frames[i].firstElementChild, { scale: 1.25 }, { scale: 1, ease: "none" }, 0);
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="story" data-nav="/story" className="bg-ivory pt-28 md:pt-44" aria-labelledby="story-title">
      <div className="wrap">
        <h2 id="story-title" data-headline className="display-lg max-w-[16ch]">
          {["MORE THAN A FRAGRANCE.", "AN IDENTITY."].map((l) => <span key={l} className="mask-line"><span style={{ animation: "none" }}>{l} </span></span>)}
        </h2>
        <div className="mt-16 grid gap-x-24 lg:mt-24 lg:grid-cols-2">
          <div className="sticky top-24 hidden h-[calc(100svh-9rem)] max-h-[52rem] self-start lg:block" aria-hidden="true">
            <div className="label-shape relative mx-auto h-full max-w-full" style={{ aspectRatio: "4/5" }}>
              {chapters.map((c, i) => {
                const picture = pictures[i % pictures.length];
                return (
                  <div key={c.title} data-frame className="absolute inset-0 overflow-hidden bg-black">
                    <div className="relative size-full">{picture && <Image src={picture.url} alt="" fill sizes="45vw" className="object-cover" />}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="space-y-20 lg:space-y-0 lg:pb-[18vh]">
            {chapters.map((c, i) => {
              const picture = pictures[i % pictures.length];
              return (
                <article key={c.title} data-chapter className="flex flex-col justify-center lg:min-h-[64vh]">
                  {picture && (
                    <div className="label-shape relative mb-8 aspect-[4/5] lg:hidden">
                      <Image src={picture.url} alt={picture.alt} fill sizes="90vw" className="object-cover" />
                    </div>
                  )}
                  <h3 className="display-md">{c.title}</h3>
                  <p className="mt-5 max-w-md text-xl leading-relaxed">{c.text}</p>
                </article>
              );
            })}
          </div>
        </div>
        <p className="pb-24 pt-16 md:pb-32"><Link href="/story" className="link text-lg">Read our story</Link></p>
      </div>
    </section>
  );
}
