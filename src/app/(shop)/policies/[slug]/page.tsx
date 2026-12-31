import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { policies, type PolicyKey } from "@/data/policies";
import { getStore } from "@/server/catalogue";

type Props = { params: Promise<{ slug: string }> };
const get = (slug: string) => (Object.hasOwn(policies, slug) ? (slug as PolicyKey) : null);

export const generateStaticParams = () => Object.keys(policies).map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = get((await params).slug);
  return key ? { title: policies[key].title, alternates: { canonical: `/policies/${key}` } } : {};
}

export default async function PolicyPage({ params }: Props) {
  const key = get((await params).slug);
  if (!key) notFound();
  const { settings } = await getStore();
  const body = settings.policies[key] || policies[key].body;
  return (
    <article className="wrap pb-28 pt-32 md:pt-40">
      <h1 className="display-lg">{policies[key].title}</h1>
      <div className="mt-12 max-w-2xl space-y-9">
        {body.split(/\n\s*\n/).map((block, i) => {
          const [first, ...rest] = block.split("\n");
          const isHeading = rest.length > 0 && first === first.toUpperCase();
          return (
            <section key={i}>
              {isHeading && <h2 className="mb-2 text-xl">{first.charAt(0) + first.slice(1).toLowerCase()}</h2>}
              <p className="whitespace-pre-line">{isHeading ? rest.join("\n") : block}</p>
            </section>
          );
        })}
      </div>
    </article>
  );
}
