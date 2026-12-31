import type { Metadata } from "next";
import { Eye, Gem, Hand, HandCoins, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Scallop } from "@/components/brand";
import { FragrancePyramid } from "@/components/fragrance-pyramid";
import { Closing } from "@/components/home/closing";
import { CollectionStack } from "@/components/home/collection-stack";
import { Hero } from "@/components/home/hero";
import { StoryScroll } from "@/components/home/story-scroll";
import { PerformanceCurve } from "@/components/performance-curve";
import { ReviewList } from "@/components/reviews";
import { siteUrl } from "@/data/site";
import { formatPkr } from "@/lib/format";
import { getStore, pickFeatured } from "@/server/catalogue";
import { approvedReviews } from "@/server/reviews";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [{ products, homepage }, reviews] = await Promise.all([getStore(), approvedReviews()]);
  const featured = pickFeatured(products, homepage);
  const prices = products.map((p) => p.price);
  const from = prices.length ? formatPkr(Math.min(...prices)) : null;

  const reasons = [
    { Icon: Hand, title: "Carefully chosen profiles", text: "A small collection on purpose. Each perfume has one clear mood, so choosing is easy and wearing it feels deliberate." },
    { Icon: Gem, title: "Made to be kept", text: "Heavy clear glass, solid beech or black caps, and an illustrated label for every scent. It earns its place on the shelf." },
    { Icon: Eye, title: "A distinct identity", text: "Red for Dark Romance, apricot for First Night, pink for Flora Bliss, indigo for Valle Smoke. No two are related by accident." },
    { Icon: HandCoins, title: "Luxury within reach", text: `Extrait de parfum, 50 ml${from ? `, from ${from}` : ""}. The price is the price, with delivery shown before you order.` },
    { Icon: Sparkles, title: "Designed to be remembered", text: "Composed for the moment someone leans in and asks what you are wearing." },
  ];

  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "DENOVA", url: siteUrl, logo: `${siteUrl}/brand/denova-logo.png` },
    { "@context": "https://schema.org", "@type": "WebSite", name: "DENOVA", url: siteUrl },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero content={homepage} />
      <StoryScroll products={featured} />
      <CollectionStack products={featured} />

      <section className="relative z-10 bg-black pb-28 pt-28 text-ivory md:pb-40 md:pt-40" aria-labelledby="notes-title">
        <div className="wrap">
          <h2 id="notes-title" className="display-lg max-w-[18ch]">You can’t smell a photograph. So read the scent instead.</h2>
          <p className="mb-16 mt-6 max-w-xl text-lg md:mb-24">Every perfume unfolds in three layers. Choose a layer, then a note, to learn what the words on a perfume page really smell like. This is a general guide, not the recipe of any one DENOVA perfume.</p>
          <FragrancePyramid />
          <div className="mt-28 md:mt-40">
            <h2 className="display-md mb-10 max-w-[22ch]">How an extrait moves through your day</h2>
            <PerformanceCurve />
          </div>
        </div>
      </section>

      <div className="relative z-10 bg-black"><Scallop className="text-ivory" /></div>
      <section className="relative bg-ivory pb-24 md:pb-36" aria-labelledby="why-title">
        <div className="wrap grid gap-14 pt-20 md:pt-32 lg:grid-cols-[1fr_1.25fr] lg:gap-24">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="why-title" className="display-lg">Why DENOVA?</h2>
            <div className="label-shape relative mt-10 aspect-[4/5] max-w-md max-lg:hidden">
              <Image src="/media/first-studio.jpg" alt="First Night, a clear glass bottle with a black cap and an apricot petal label" fill sizes="28rem" className="object-cover" />
            </div>
          </div>
          <ul>
            {reasons.map(({ Icon, title, text }) => (
              <li key={title} className="grid grid-cols-[3.5rem_1fr] border-t border-ink/30 py-9 last:border-b md:grid-cols-[6rem_1fr] md:py-11">
                <Icon size={34} strokeWidth={1} className="mt-1 text-gold" aria-hidden />
                <div><h3 className="text-2xl md:text-[1.9rem]">{title}</h3><p className="mt-3 max-w-lg text-lg">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-champagne py-24 md:py-32" aria-labelledby="reviews-title">
        <div className="wrap">
          <h2 id="reviews-title" className="display-lg max-w-[16ch]">{reviews.length ? "What people say about wearing it" : "The first reviews are still unwritten"}</h2>
          {reviews.length ? (
            <div className="mt-14"><ReviewList reviews={reviews.slice(0, 6)} showProduct /></div>
          ) : (
            <div className="mt-7 max-w-xl text-lg">
              <p>We have no customer reviews to show you yet, and we won’t make any up. If you own a DENOVA perfume, tell the next person what it is really like.</p>
              <Link href="/collection" className="btn btn-ink mt-8">Choose a perfume to review</Link>
            </div>
          )}
        </div>
      </section>
      <div className="bg-champagne"><Scallop className="text-black" /></div>
      <Closing />
    </>
  );
}
