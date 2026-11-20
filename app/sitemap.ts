import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { CATEGORIES, COLLECTIONS, SITE } from "@/lib/site";
import { PAGES } from "@/lib/pages";
import { ARTICLES } from "@/lib/articles";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const PRODUCTS = await getCatalog();
  const u = (p: string) => `${SITE.url}${p}`;
  return [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    ...[...CATEGORIES, ...COLLECTIONS].map((c) => ({ url: u(`/kategorija/${c.slug}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...PRODUCTS.map((p) => ({ url: u(`/proizvod/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.7, images: p.images.slice(0, 3).map((i) => (i.startsWith("http") ? i : u(i))) })),
    ...PAGES.map((p) => ({ url: u(`/${p.slug}`), changeFrequency: "monthly" as const, priority: 0.3 })),
    { url: u("/saveti"), changeFrequency: "monthly" as const, priority: 0.4 },
    ...ARTICLES.map((a) => ({ url: u(`/saveti/${a.slug}`), changeFrequency: "yearly" as const, priority: 0.4 })),
  ];
}
