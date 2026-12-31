import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Scallop } from "@/components/brand";
import { FragrancePyramid } from "@/components/fragrance-pyramid";
import { Film } from "@/components/film";
import { PerformanceCurve } from "@/components/performance-curve";
import { BuyPanel } from "@/components/product/buy-panel";
import { Gallery } from "@/components/product/gallery";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ReviewForm } from "@/components/product/review-form";
import { ProductTile } from "@/components/product-tile";
import { ReviewList, Stars } from "@/components/reviews";
import { siteUrl } from "@/data/site";
import { longevityText, projectionWords, sillageWords } from "@/lib/product-text";
import type { Product } from "@/lib/schemas";
import { getStore } from "@/server/catalogue";
import { approvedReviews } from "@/server/reviews";

type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => {
  const store = await getStore();
  return { ...store, product: store.products.find((p) => p.slug === slug) };
};

export async function generateStaticParams() {
  return (await getStore()).products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product: p } = await find((await params).slug);
  if (!p) return {};
  const title = `${p.name}, ${p.concentration} ${p.sizeMl} ml`;
  const description = `${p.tagline} ${p.description}`.slice(0, 155);
  return {
    title,
    description,
    alternates: { canonical: `/perfume/${p.slug}` },
    openGraph: { title: `${title} | DENOVA`, description, url: `/perfume/${p.slug}`, images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt })) },
  };
}

/** Closest in mood first, then collection order. */
function related(product: Product, all: Product[]) {
  const score = (p: Product) => p.moods.filter((m) => product.moods.includes(m)).length * 2 + (p.family && p.family === product.family ? 3 : 0);
  return all.filter((p) => p.id !== product.id).sort((a, b) => score(b) - score(a) || a.sort - b.sort).slice(0, 3);
}

function Meter({ title, value, words, help }: { title: string; value: number | null; words: string[]; help: string }) {
  return (
    <div className="border-t border-ivory/40 pt-5">
      <dt className="font-display text-xl font-bold">{title}</dt>
      <dd>
        <p className="mt-1 text-lg">{value ? words[value - 1] : "Not published yet"}</p>
        <div className="my-4 flex gap-1.5" aria-hidden="true">
          {words.map((w, i) => <span key={w} className={`h-1.5 flex-1 ${value && i < value ? "bg-champagne" : "bg-ivory/20"}`} />)}
        </div>
        <p className="text-ivory/85">{help}</p>
      </dd>
    </div>
  );
}

export default async function PerfumePage({ params }: Props) {
  const [{ product: p, products }, allReviews] = await Promise.all([find((await params).slug), approvedReviews()]);
  if (!p) notFound();
  const reviews = allReviews.filter((r) => r.productId === p.id);
  // Sample text never counts towards a rating, on the page or in search results.
  const real = reviews.filter((r) => r.kind !== "sample");
  const average = real.length ? real.reduce((n, r) => n + r.rating, 0) / real.length : null;
  const film = p.videos[0];
  const absolute = (u: string) => new URL(u, siteUrl).href;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `DENOVA ${p.name}`,
    description: p.description,
    image: p.images.map((i) => absolute(i.url)),
    sku: p.id,
    brand: { "@type": "Brand", name: "DENOVA" },
    category: "Perfume",
    size: `${p.sizeMl} ml`,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/perfume/${p.slug}`,
      priceCurrency: "PKR",
      price: p.price,
      itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${p.stock > 0 ? "InStock" : "OutOfStock"}`,
    },
    ...(average && { aggregateRating: { "@type": "AggregateRating", ratingValue: average.toFixed(1), reviewCount: real.length } }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto grid max-w-[110rem] pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-28 lg:pl-[clamp(1.25rem,4.5vw,4.5rem)]">
        <Gallery product={p} />
        <div className="px-5 py-10 md:px-[4.5vw] lg:py-0 lg:pl-0">
          <div className="max-w-xl lg:sticky lg:top-24">
            <BuyPanel product={p} />
          </div>
        </div>
      </div>

      <div className="mt-16 bg-ivory md:mt-28"><Scallop className="text-black" /></div>
      <section className="bg-black py-20 text-ivory md:py-32" aria-labelledby="notes-title">
        <div className="wrap">
          <h2 id="notes-title" className="display-lg mb-14 md:mb-20">What {p.name} smells like</h2>
          <FragrancePyramid notes={p.notes} theme={p.theme} name={p.name} />
        </div>
      </section>

      {film && (
        <section className="relative h-svh overflow-hidden bg-black text-ivory" aria-label={`${p.name} film`}>
          <Film sources={[{ url: film.url }]} poster={film.poster} alt={`${p.name} turning in slow light`} className="[&_video]:object-[50%_72%] [&_img]:object-[50%_72%]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.8),rgb(0_0_0/0)_45%)]" />
          <p className="wrap pointer-events-none absolute inset-x-0 bottom-24 md:bottom-16"><span className="display-md block max-w-[14ch] font-display font-bold">{p.tagline}</span></p>
        </section>
      )}

      <section className="bg-black py-20 text-ivory md:py-32" aria-labelledby="wear-title">
        <div className="wrap">
          <h2 id="wear-title" className="display-lg mb-14">How it wears</h2>
          <PerformanceCurve performance={p.performance} />
          <dl className="mt-20 grid gap-x-12 gap-y-12 md:grid-cols-3">
            <div className="border-t border-ivory/40 pt-5">
              <dt className="font-display text-xl font-bold">Longevity</dt>
              <dd><p className="mt-1 text-lg">{longevityText(p)}</p><p className="mt-4 text-ivory/85">The total time you can expect to notice it, from first spray to the last trace.</p></dd>
            </div>
            <Meter title="Projection" value={p.performance.projection} words={projectionWords} help="How far from your skin people can notice it." />
            <Meter title="Sillage" value={p.performance.sillage} words={sillageWords} help="The trail you leave as you move through a room." />
          </dl>
          <dl className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-2">
            {[["Best occasion", p.occasions], ["Best season", p.seasons]].map(([title, list]) => (
              <div key={title as string} className="border-t border-ivory/40 pt-5">
                <dt className="font-display text-xl font-bold">{title}</dt>
                <dd className="mt-1 text-lg">{list.length ? (list as string[]).join(", ") : "Not published yet"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <div className="bg-black"><Scallop className="text-ivory" /></div>

      <section className="wrap py-16 md:py-28" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="display-md">Reviews of {p.name}</h2>
        {average ? <p className="mt-4 flex items-center gap-3"><Stars rating={average} /> {average.toFixed(1)} from {real.length} {real.length === 1 ? "review" : "reviews"}</p> : <p className="mt-4">No reviews yet.</p>}
        {reviews.length > 0 && <div className="mt-12"><ReviewList reviews={reviews} /></div>}
        <div className="mt-8"><ReviewForm productId={p.id} productName={p.name} /></div>
      </section>

      <section className="wrap pb-20 md:pb-28" aria-labelledby="related-title">
        <h2 id="related-title" className="display-md mb-9">Close in mood</h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-7">
          {related(p, products).map((r) => <li key={r.id}><ProductTile product={r} /></li>)}
        </ul>
      </section>
      <RecentlyViewed currentId={p.id} />
    </>
  );
}
