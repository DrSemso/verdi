import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin, type ProductRow } from "@/lib/admin";
import ProductForm from "@/components/admin/ProductForm";
import { CATEGORIES } from "@/lib/site";
import { htmlToText } from "@/lib/format";

export default async function ProductEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sacuvano?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb } = await requireAdmin();
  let p: ProductRow | null = null;
  if (id !== "novi") {
    const { data } = await sb.from("products").select("*,variants(id,size,stock,position)").eq("id", Number(id)).maybeSingle();
    if (!data) notFound();
    p = data as ProductRow;
  }
  const { data: g } = await sb.from("products").select("group_key").not("group_key", "is", null).limit(2000);
  const { data: sib } = p?.group_key
    ? await sb.from("products").select("id,color,name").eq("group_key", p.group_key).neq("id", p.id).order("rank")
    : { data: [] };
  const siblings = (sib ?? []).map((x) => x.color || x.name);
  const groups = [...new Set((g ?? []).map((x) => x.group_key as string))].sort();
  return (
    <>
      <Link href="/admin/proizvodi" className="adm-link">
        ← Svi proizvodi
      </Link>
      <div className="adm-head">
        <h1>{p ? p.name : "Novi proizvod"}</h1>
        {p && (
          <Link href={`/proizvod/${p.slug}`} target="_blank" className="adm-link">
            Pogledaj u prodavnici ↗
          </Link>
        )}
      </div>
      {sp.sacuvano !== undefined && <p className="adm-ok">Sačuvano ✓ Prodavnica je osvežena.</p>}
      <ProductForm
        siblings={siblings}
        groups={groups}
        categories={CATEGORIES.map((c) => ({ slug: c.slug, name: c.name }))}
        initial={
          p
            ? {
                id: p.id,
                name: p.name,
                category: p.category,
                color: p.color ?? "",
                groupKey: p.group_key ?? "",
                price: p.price,
                regularPrice: p.regular_price,
                description: htmlToText(p.description),
                images: p.images,
                video: p.video ?? null,
                sizeMatrix: p.size_matrix ?? "",
                badge: p.badge ?? "",
                active: p.active,
                featured: p.featured,
                variants: [...p.variants].sort((a, b) => a.position - b.position).map((v) => ({ size: v.size, stock: v.stock })),
              }
            : null
        }
      />
    </>
  );
}
