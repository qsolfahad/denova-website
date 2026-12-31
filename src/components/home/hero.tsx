"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Homepage } from "@/lib/schemas";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { Film } from "../film";

/** Splits the headline into short lines so each can rise from behind its own mask. */
function toLines(text: string) {
  const words = text.trim().split(/\s+/);
  const count = words.length > 3 ? 3 : words.length;
  const target = text.length / count;
  const lines: string[] = [""];
  for (const word of words) {
    const line = lines[lines.length - 1];
    if (line && line.length + word.length / 2 > target && lines.length < count) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

export function Hero({ content }: { content: Homepage }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const scrollTrigger = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
        gsap.to("[data-film]", { yPercent: 14, scale: 1.06, ease: "none", scrollTrigger });
        gsap.to("[data-copy]", { yPercent: -22, opacity: 0, ease: "none", scrollTrigger: { ...scrollTrigger, end: "75% top" } });
      });
    },
    { scope: root },
  );
  const sources = [
    ...(content.heroVideoMobile ? [{ url: content.heroVideoMobile, media: "(max-width: 767px)" }] : []),
    ...(content.heroVideo ? [{ url: content.heroVideo }] : []),
  ];

  return (
    <section ref={root} className="relative h-svh min-h-[38rem] overflow-hidden bg-black text-ivory" aria-label="Introduction">
      <div data-film className="absolute inset-0">
        <Film sources={sources} poster={content.heroPoster} posterMobile={content.heroPosterMobile} alt="DENOVA perfume bottles in slow, coloured light" priority />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.82),rgb(0_0_0/0)_55%)] md:bg-[linear-gradient(to_right,rgb(0_0_0/0.7),rgb(0_0_0/0)_62%)]" />
      <div data-copy className="wrap pointer-events-none relative z-10 flex h-full flex-col justify-end pb-24 md:justify-center md:pb-0 md:pt-16">
        <h1 className="display-xl">
          {toLines(content.heroHeadline).map((line, i) => (
            <span key={line} className="mask-line" style={{ "--i": i } as React.CSSProperties}><span>{line} </span></span>
          ))}
        </h1>
        <div className="soft-in">
          <p className="mt-6 max-w-sm text-lg md:text-xl">{content.heroText}</p>
          <div className="pointer-events-auto mt-8 flex flex-wrap gap-3 md:mt-10 md:gap-4">
            <Link href="/collection" className="btn btn-champagne uppercase">Explore collection</Link>
            <Link href="/discover" className="btn btn-line-ivory uppercase">Discover your scent</Link>
          </div>
        </div>
      </div>
      <a href="#story" aria-label="Scroll to the story" className="absolute bottom-0 left-1/2 z-10 flex h-16 w-11 -translate-x-1/2 justify-center">
        <span className="scroll-cue block h-full w-px bg-champagne" />
      </a>
    </section>
  );
}
