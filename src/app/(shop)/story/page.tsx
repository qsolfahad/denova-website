import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Logo, Scallop } from "@/components/brand";
import { getStore } from "@/server/catalogue";

export const metadata: Metadata = {
  title: "Our story",
  description: "Why DENOVA makes a small collection, how each bottle got its colour, and what the label means.",
  alternates: { canonical: "/story" },
};

export default async function StoryPage() {
  const { products } = await getStore();
  return (
    <>
      <section className="relative flex min-h-svh items-end overflow-hidden bg-black text-ivory">
        <Image src="/media/story-wide.jpg" alt="Valle Smoke standing in drifting blue smoke" fill preload quality={85} sizes="100vw" className="object-cover object-[80%_50%]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.88),rgb(0_0_0/0.1)_75%)]" />
        <div className="wrap relative pb-20">
          <h1 className="display-xl max-w-[14ch]">More than a fragrance. An identity.</h1>
        </div>
      </section>

      <section className="wrap grid gap-12 py-24 md:py-36 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
        <h2 className="display-lg">People remember how you made a room feel</h2>
        <div className="max-w-2xl space-y-6 text-xl leading-relaxed">
          <p>Clothes are seen, words are heard, and then both are over. Scent works differently. It arrives before you speak and stays a while after you go.</p>
          <p>DENOVA is built around that idea. We think a perfume should say something true about the person wearing it, so we don’t ask you to choose between dozens of near twins. We make a few, and give each one a character you can recognise across a table.</p>
          <p>Choosing one should feel less like shopping and more like being introduced.</p>
        </div>
      </section>

      <div><Scallop className="text-black" /></div>
      <section className="bg-black py-20 text-ivory md:py-32">
        <div className="wrap">
          <h2 className="display-lg max-w-[18ch]">Every bottle has its own weather</h2>
          <p className="mt-6 max-w-xl text-lg">The label is the first note. Its colour and texture are chosen to feel like the perfume before you have opened it.</p>
          <ul className="mt-16 space-y-20 md:mt-24 md:space-y-32">
            {products.map((p, i) => (
              <li key={p.id} className="grid items-center gap-8 md:grid-cols-2 md:gap-20">
                {p.images[0] && (
                  <Link href={`/perfume/${p.slug}`} className={`label-shape relative mx-auto block aspect-[4/5] w-full max-w-md overflow-hidden ${i % 2 ? "md:order-2" : ""}`}>
                    <Image src={p.images[0].url} alt={p.images[0].alt} fill sizes="(min-width:768px) 28rem, 90vw" className="object-cover transition-transform duration-[1.2s] ease-label hover:scale-105" />
                  </Link>
                )}
                <div>
                  <h3 className="display-md">{p.name}</h3>
                  <p className="mt-4 max-w-md text-lg">{p.description}</p>
                  <Link href={`/perfume/${p.slug}`} className="link mt-5 inline-flex min-h-11 items-center">Meet {p.name}</Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="bg-black"><Scallop className="text-champagne" /></div>
      <section className="bg-champagne py-24 text-center md:py-36">
        <div className="wrap flex flex-col items-center gap-9">
          <Logo className="w-[min(70vw,30rem)]" />
          <p className="max-w-lg text-xl">Not sure where to begin? Three questions are enough to point you in the right direction.</p>
          <Link href="/discover" className="btn btn-ink">Discover your scent</Link>
        </div>
      </section>
    </>
  );
}
