import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import { applyFilters, getCategory, onePerGroup, productsIn, sizesIn, sortProducts, SORTS, type SortKey } from "@/lib/products";
import { CATEGORIES, COLLECTIONS, FAQ_GENERAL, SITE } from "@/lib/site";
import { Faq, ProductGrid } from "@/components/Sections";
import SortSelect from "@/components/SortSelect";

const PER_PAGE = 24;

type SP = { sort?: string; strana?: string; velicina?: string; akcija?: string };
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export function generateStaticParams() {
  return [...CATEGORIES, ...COLLECTIONS].map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = getCategory(slug);
  if (!c) return {};
  return {
    title: c.title,
    description: `${c.description} Plaćanje pouzećem, dostava ${SITE.deliveryDays}.`,
    alternates: { canonical: `/kategorija/${slug}` },
  };
}

function href(slug: string, sp: SP, patch: Partial<SP>) {
  const p = new URLSearchParams();
  const all = { ...sp, strana: undefined, ...patch };
  if (all.sort && all.sort !== "preporuceno") p.set("sort", all.sort);
  if (all.velicina) p.set("velicina", all.velicina);
  if (all.akcija) p.set("akcija", "1");
  if (all.strana && all.strana !== "1") p.set("strana", all.strana);
  const qs = p.toString();
  return `/kategorija/${slug}${qs ? `?${qs}` : ""}`;
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const c = getCategory(slug);
  if (!c) notFound();

  const sort = (SORTS.some((s) => s.key === sp.sort) ? sp.sort : slug === "novo" ? "najnovije" : "preporuceno") as SortKey;
  const base = productsIn(await getCatalog(), slug);
  const sizes = sizesIn(base);
  const velicina = sp.velicina && sizes.includes(sp.velicina) ? sp.velicina : undefined;
  const akcija = sp.akcija === "1";
  const filtered = applyFilters(base, { velicina, akcija });
  // Kod filtera po veličini prikazujemo svaku boju; inače jednu po modelu
  const all = sortProducts(velicina ? filtered : onePerGroup(sortProducts(filtered, sort)), sort);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, parseInt(sp.strana || "1", 10) || 1));
  const items = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const hasSale = slug !== "snizeno" && base.some((p) => p.regularPrice);

  const nums: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Početna", item: `${SITE.url}/` },
      { "@type": "ListItem", position: 2, name: c.title, item: `${SITE.url}/kategorija/${slug}` },
    ],
  };

  return (
    <>
      <section className="cat-head">
        <div className="wrap">
          <nav className="crumb" aria-label="Putanja">
            <Link href="/">Početna</Link>
            <span className="sep">/</span>
            <span>{c.title}</span>
          </nav>
          <h1>{c.title}</h1>
          <p className="lead">{c.description}</p>
          <div className="chips">
            <Link href={href(slug, sp, { akcija: undefined, velicina: undefined })} className={`chip${!akcija && !velicina ? " on" : ""}`}>
              Sve: {c.name}
            </Link>
            {hasSale && (
              <Link href={href(slug, sp, { akcija: akcija ? undefined : "1" })} className={`chip chip-sale${akcija ? " on" : ""}`}>
                Na akciji
              </Link>
            )}
          </div>
          {sizes.length > 1 && (
            <div className="chips sizes-f" aria-label="Filter po veličini">
              <span className="chips-lab">Veličina:</span>
              {sizes.map((s) => (
                <Link key={s} href={href(slug, sp, { velicina: velicina === s ? undefined : s })} className={`chip sm${velicina === s ? " on" : ""}`} rel="nofollow">
                  {s}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="wrap plist">
        <div className="sortbar">
          <span className="count">
            {all.length} {all.length % 10 === 1 && all.length % 100 !== 11 ? "proizvod" : "proizvoda"}
          </span>
          <Suspense>
            <SortSelect value={sort} />
          </Suspense>
        </div>
        {items.length ? (
          <ProductGrid products={items} priorityCount={3} />
        ) : (
          <div className="empty">
            <p>Nema proizvoda za izabrani filter.</p>
            <Link href={`/kategorija/${slug}`} className="btn btn-outline">
              Poništi filter
            </Link>
          </div>
        )}

        {pages > 1 && (
          <>
            <nav className="pager pager-d" aria-label="Stranice">
              {page > 1 ? <Link href={href(slug, sp, { strana: String(page - 1) })} aria-label="Prethodna">←</Link> : <span className="dis">←</span>}
              {nums.map((n, i) =>
                n === "…" ? (
                  <span key={`g${i}`} className="gap">
                    …
                  </span>
                ) : n === page ? (
                  <span key={n} className="cur" aria-current="page">
                    {n}
                  </span>
                ) : (
                  <Link key={n} href={href(slug, sp, { strana: String(n) })}>
                    {n}
                  </Link>
                ),
              )}
              {page < pages ? <Link href={href(slug, sp, { strana: String(page + 1) })} aria-label="Sledeća">→</Link> : <span className="dis">→</span>}
            </nav>
            <nav className="pager pager-m" aria-label="Stranice">
              {page > 1 ? <Link href={href(slug, sp, { strana: String(page - 1) })}>Nazad</Link> : <span className="dis">Nazad</span>}
              <span className="gap">
                {page}/{pages}
              </span>
              {page < pages ? <Link href={href(slug, sp, { strana: String(page + 1) })}>Dalje</Link> : <span className="dis">Dalje</span>}
            </nav>
          </>
        )}
      </div>

      <Faq items={FAQ_GENERAL} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
