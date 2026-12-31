"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

export function Closing() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo("[data-lineup]", { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: 0.4 } });
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} className="relative flex min-h-svh flex-col items-center overflow-hidden bg-black text-center text-ivory" aria-labelledby="closing-title">
      <div data-lineup className="absolute inset-0">
        <Image src="/media/lineup.jpg" alt="Dark Romance, First Night, Flora Bliss and Valle Smoke side by side" fill sizes="100vw" className="object-cover object-bottom max-md:hidden" />
        <Image src="/media/lineup-tall.jpg" alt="Dark Romance and Valle Smoke side by side" fill sizes="100vw" className="object-cover object-bottom md:hidden" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0),rgb(0_0_0/0.45)_35%,rgb(0_0_0/0)_60%)]" />
      <div className="wrap relative pt-20 md:pt-24">
        <h2 id="closing-title" className="display-lg mx-auto max-w-[18ch]">YOUR SIGNATURE SCENT IS WAITING.</h2>
        <p className="mt-5 text-xl">Make every entrance unforgettable.</p>
        <Link href="/collection" className="btn btn-champagne mt-8 uppercase">Shop DENOVA</Link>
      </div>
    </section>
  );
}
