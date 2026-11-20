import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { CATEGORIES } from "@/lib/site";
import ReorderList from "@/components/admin/ReorderList";

export default async function Raspored({ searchParams }: { searchParams: Promise<{ kat?: string }> }) {
  const sp = await searchParams;
  const kat = CATEGORIES.some((c) => c.slug === sp.kat) ? sp.kat! : CATEGORIES[0].slug;
  const { sb } = await requireAdmin();
  const { data } = await sb.from("products").select("id,name,color,price,images,active,variants(stock)").eq("category", kat).order("rank").limit(1000);
  const rows = (data ?? []).map((p) => ({ id: p.id as number, name: [p.name, p.color].filter(Boolean).join(" · ") as string, price: p.price as number, image: (p.images as string[])[0] || "/brand/placeholder.svg", inStock: (p.variants as { stock: number }[]).some((v) => v.stock > 0), active: p.active as boolean }));
  return (
    <>
      <div className="adm-head">
        <h1>Raspored</h1>
      </div>
      <p className="muted adm-intro">
        Redosled kojim se proizvodi prikazuju u kategoriji (i na „Sve“). Svaka boja je poseban red; na listama se prikazuje prva boja modela. Prevuci red mišem ili koristi strelice, pa klikni <b>Sačuvaj raspored</b>.
        Rasprodati proizvodi se na sajtu uvek prikazuju na kraju.
      </p>
      <div className="adm-tabs">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/admin/raspored?kat=${c.slug}`} className={c.slug === kat ? "on" : ""}>
            {c.name}
          </Link>
        ))}
      </div>
      {rows.length ? <ReorderList key={kat} items={rows} /> : <p className="adm-empty">U ovoj kategoriji nema proizvoda.</p>}
    </>
  );
}
