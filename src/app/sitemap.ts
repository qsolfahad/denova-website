import type { MetadataRoute } from "next";
import { siteUrl } from "@/data/site";
import { getStore } from "@/server/catalogue";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getStore();
  const page = (path: string, priority: number) => ({ url: `${siteUrl}${path}`, priority });
  return [
    page("", 1),
    page("/collection", 0.9),
    ...products.map((p) => ({ ...page(`/perfume/${p.slug}`, 0.9), images: p.images.slice(0, 3).map((i) => new URL(i.url, siteUrl).href.replace(/&/g, "&amp;")) })),
    page("/discover", 0.7),
    page("/story", 0.6),
    page("/contact", 0.4),
    ...["shipping", "privacy", "terms"].map((s) => page(`/policies/${s}`, 0.2)),
  ];
}
