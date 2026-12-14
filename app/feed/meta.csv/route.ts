import { getCatalog } from "@/lib/catalog";
import { productsIn } from "@/lib/products";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

// Meta (Facebook/Instagram) katalog: jedan red po proizvodu (boji); id = slug, isto kao content_ids u Pixel-u.
export async function GET() {
  const all = await getCatalog();
  const sale = new Set(productsIn(all, "snizeno").map((p) => p.id));
  const abs = (u: string) => (u.startsWith("http") ? u : `${SITE.url}${u}`);
  const text = (html: string) => html.replace(/<\/p>\s*<p>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const cols = ["id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "additional_image_link", "brand", "item_group_id", "color", "size", "product_type", "custom_label_0", "custom_label_1"];
  const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = all.map((p) => {
    const sizes = p.variants.filter((v) => v.stock > 0).map((v) => v.size);
    const regular = p.regularPrice ?? p.price;
    return [
      p.slug,
      p.name.slice(0, 150),
      (text(p.description) || p.name).slice(0, 5000),
      p.inStock ? "in stock" : "out of stock",
      "new",
      `${regular} RSD`,
      p.regularPrice ? `${p.price} RSD` : "",
      `${SITE.url}/proizvod/${p.slug}`,
      abs(p.images[0]),
      p.images.slice(1, 10).map(abs).join(","),
      "Verdi",
      p.groupKey ?? p.slug,
      p.color ?? "",
      sizes.join(","),
      p.category,
      sale.has(p.id) ? "rasprodaja" : "",
      p.category,
    ]
      .map(esc)
      .join(",");
  });
  return new Response([cols.join(","), ...rows].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "public, s-maxage=3600" },
  });
}
