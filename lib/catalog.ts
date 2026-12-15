import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublic, hasSupabase } from "./supabase";
import { attachSiblings, newIds, sizeOrder, summaryOf, type Product } from "./products";
import { colorHex } from "./site";

export const CATALOG_TAG = "products";

type Row = {
  id: number;
  slug: string;
  name: string;
  category: string;
  color: string | null;
  group_key: string | null;
  old_slug?: string | null;
  price: number;
  regular_price: number | null;
  images: string[];
  video?: string | null;
  description: string;
  size_matrix: string | null;
  badge: "bestseller" | "novo" | null;
  featured: boolean;
  rank: number;
  created_at: string;
  variants: { size: string; stock: number; position: number }[];
};

export function fromRow(r: Row): Product {
  const variants = [...(r.variants ?? [])]
    .sort((a, b) => a.position - b.position || sizeOrder(a.size, b.size))
    .map((v) => ({ size: v.size, stock: v.stock }));
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    color: r.color,
    colorHex: colorHex(r.color),
    groupKey: r.group_key,
    oldSlug: r.old_slug ?? null,
    price: r.price,
    regularPrice: r.regular_price && r.regular_price > r.price ? r.regular_price : null,
    images: r.images?.length ? r.images : ["/brand/placeholder.svg"],
    video: r.video ?? null,
    description: r.description || "",
    summary: summaryOf(r.description || ""),
    sizeMatrix: r.size_matrix,
    badge: r.badge,
    featured: r.featured,
    rank: r.rank,
    createdAt: r.created_at,
    variants,
    inStock: variants.some((v) => v.stock > 0),
  };
}

const COLS = "id,slug,name,category,color,group_key,old_slug,price,regular_price,images,video,description,size_matrix,badge,featured,rank,created_at,variants(size,stock,position)";

async function load(): Promise<Product[]> {
  if (!hasSupabase) {
    // Samo za lokalni razvoj: probni katalog iz JSON fajla (nikad u produkciji).
    const fx = process.env.NODE_ENV !== "production" || process.env.CATALOG_FIXTURE_ALLOW ? process.env.CATALOG_FIXTURE : undefined;
    if (!fx) return [];
    const { readFile } = await import("node:fs/promises");
    return (JSON.parse(await readFile(fx, "utf8")) as Row[]).map(fromRow);
  }
  const sb = createSupabasePublic();
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("products").select(COLS).eq("active", true).order("rank").range(from, from + 999);
    if (error) {
      console.error("catalog", error.message);
      throw new Error("catalog-unavailable");
    }
    out.push(...(data as unknown as Row[]));
    if (!data || data.length < 1000) break;
  }
  return out.map(fromRow);
}

function enrich(list: Product[]) {
  const ids = newIds(list);
  return attachSiblings(list.map((p) => ({ ...p, isNew: p.badge === "novo" || (p.badge !== "bestseller" && ids.has(p.id)) })));
}

/** Ceo aktivni katalog, keširan; admin ga osvežava preko revalidateTag. */
export const getCatalog = unstable_cache(async () => enrich(await load()), ["catalog-v3"], { tags: [CATALOG_TAG], revalidate: 600 });

export async function getProductBySlug(slug: string) {
  return (await getCatalog()).find((p) => p.slug === slug) ?? null;
}

/** Nova adresa za stari Shopify handle: model razdvojen po bojama vodi na stranicu modela. */
export function legacyTarget(catalog: Product[], handle: string): string | null {
  const direct = catalog.find((x) => x.slug === handle);
  if (direct) return `/proizvod/${direct.slug}`;
  const old = catalog.filter((x) => x.oldSlug === handle);
  const moved = old.find((x) => x.inStock) ?? old[0];
  if (!moved) return null;
  const group = moved.groupKey && catalog.filter((x) => x.groupKey === moved.groupKey).length > 1 ? moved.groupKey : null;
  return group ? `/model/${group}` : `/proizvod/${moved.slug}`;
}
