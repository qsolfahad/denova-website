import type { MetadataRoute } from "next";
import { siteUrl } from "@/data/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/account", "/checkout", "/order/", "/track"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
