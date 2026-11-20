import type { Metadata } from "next";
import Link from "next/link";
import { onePerGroup, search } from "@/lib/products";
import { getCatalog } from "@/lib/catalog";
import { ProductGrid } from "@/components/Sections";

export const metadata: Metadata = { title: "Pretraga", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const results = onePerGroup(search(await getCatalog(), q)).slice(0, 60);
  return (
    <>
      <section className="cat-head">
        <div className="wrap">
          <h1>Pretraga</h1>
          <p className="lead">{q ? <>Rezultati za „{q}“ · {results.length} {results.length === 1 ? "proizvod" : "proizvoda"}</> : "Upiši šta tražiš u polje za pretragu."}</p>
        </div>
      </section>
      <div className="wrap plist">
        {results.length ? (
          <ProductGrid products={results} />
        ) : (
          <div className="empty">
            <p>Nismo pronašli ništa za tu pretragu.</p>
            <p style={{ marginTop: 20 }}>
              <Link href="/kategorija/sve" className="btn">
                Pogledaj sve proizvode
              </Link>
            </p>
          </div>
        )}
      </div>
    </>
  );
}
