import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { discountPct, getCategory, related } from "@/lib/products";
import { getCatalog, getProductBySlug } from "@/lib/catalog";
import { FAQ_GENERAL, SITE, phoneHref } from "@/lib/site";
import { rsd } from "@/lib/format";
import Gallery from "@/components/Gallery";
import BuyBox from "@/components/BuyBox";
import { TrackView } from "@/components/MetaPixel";
import { Faq, ProductGrid, UspStrip } from "@/components/Sections";
import { IconMail, IconPhone } from "@/components/Icons";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getCatalog()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.summary.slice(0, 140)} Cena ${rsd(p.price)}. Plaćanje pouzećem.`,
    alternates: { canonical: `/proizvod/${p.slug}` },
    openGraph: { images: [p.images[0]], title: p.name },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const p = catalog.find((x) => x.slug === slug);
  if (!p) {
    // Stari Shopify linkovi (iz reklama): model razdvojen po bojama vodi na stranicu modela,
    // a parametri (fbclid, utm) se čuvaju zbog praćenja reklama.
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(await searchParams)) for (const x of [v].flat()) if (x != null) qs.append(k, x);
    const q = qs.size ? `?${qs}` : "";
    const old = catalog.filter((x) => x.oldSlug === slug);
    const moved = old.find((x) => x.inStock) ?? old[0];
    if (moved) {
      const group = moved.groupKey && catalog.filter((x) => x.groupKey === moved.groupKey).length > 1 ? moved.groupKey : null;
      permanentRedirect(group ? `/model/${group}${q}` : `/proizvod/${moved.slug}${q}`);
    }
    notFound();
  }
  const cat = getCategory(p.category);
  const pct = discountPct(p);
  const sameCat = related(catalog, p, 4);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      image: p.images,
      description: p.summary,
      brand: { "@type": "Brand", name: "Verdi" },
      color: p.color ?? undefined,
      category: cat?.title,
      offers: {
        "@type": "Offer",
        url: `${SITE.url}/proizvod/${p.slug}`,
        priceCurrency: "RSD",
        price: p.price,
        availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Početna", item: `${SITE.url}/` },
        ...(cat ? [{ "@type": "ListItem", position: 2, name: cat.title, item: `${SITE.url}/kategorija/${cat.slug}` }] : []),
        { "@type": "ListItem", position: cat ? 3 : 2, name: p.name, item: `${SITE.url}/proizvod/${p.slug}` },
      ],
    },
  ];

  return (
    <>
      <div className="wrap pdp">
        <nav className="crumb" aria-label="Putanja">
          <Link href="/">Početna</Link>
          {cat && (
            <>
              <span className="sep">/</span>
              <Link href={`/kategorija/${cat.slug}`}>{cat.title}</Link>
            </>
          )}
          <span className="sep">/</span>
          <span>{p.name}</span>
        </nav>
        <div className="pdp-grid">
          <Gallery images={p.images} name={p.name} badge={pct ? `−${pct}%` : undefined} />
          <div className="buy">
            <h1>{p.name}</h1>
            <div className="bprice">
              <span className={`now${pct ? " sale" : ""}`}>{rsd(p.price)}</span>
              {p.regularPrice && (
                <>
                  <s>{rsd(p.regularPrice)}</s>
                  <span className="tag sale">−{pct}%</span>
                </>
              )}
            </div>
            {p.regularPrice ? <p className="save">Ušteda {rsd(p.regularPrice - p.price)}</p> : <p className="vat">PDV uračunat u cenu</p>}

            <TrackView ids={[p.slug]} value={p.price} name={p.name} />
            <BuyBox
              slug={p.slug}
              name={p.name}
              price={p.price}
              regularPrice={p.regularPrice}
              image={p.images[0]}
              color={p.color}
              variants={p.variants}
              siblings={p.siblings}
              sizeMatrix={p.sizeMatrix}
            />

            <UspStrip />

            {p.summary && <p className="b-sum">{p.summary.length > 240 ? `${p.summary.slice(0, p.summary.lastIndexOf(" ", 240))}…` : p.summary}</p>}

            <div className="b-acc">
              <details className="acc" open>
                <summary>
                  Opis
                  <i aria-hidden />
                </summary>
                <div className="acc-body rte">{p.description ? <div dangerouslySetInnerHTML={{ __html: p.description }} /> : <p>{cat?.description}</p>}</div>
              </details>
              <details className="acc">
                <summary>
                  Dostava i plaćanje
                  <i aria-hidden />
                </summary>
                <div className="acc-body">
                  <p>
                    Plaćaš pouzećem, kuriru kad preuzmeš paket. Dostava u celoj Srbiji traje {SITE.deliveryDays}. Cena dostave je {rsd(SITE.shippingPrice)}, a besplatna je za
                    porudžbine preko {rsd(SITE.freeShippingFrom)}.
                  </p>
                </div>
              </details>
              <details className="acc">
                <summary>
                  Zamena veličine
                  <i aria-hidden />
                </summary>
                <div className="acc-body">
                  <p>
                    Imaš {SITE.returnDays} dana od prijema da zameniš veličinu ili vratiš proizvod, ako je neoštećen i sa originalnom etiketom. Detalji na stranici{" "}
                    <Link href="/zamena-i-povrat" className="link-u">
                      Zamena i povrat
                    </Link>
                    .
                  </p>
                </div>
              </details>
              <details className="acc">
                <summary>
                  Materijal i nega
                  <i aria-hidden />
                </summary>
                <div className="acc-body">
                  <p>Tačan sastav materijala je na etiketi proizvoda. Preporučeno pranje na 30°C, ne izbeljivati, sušiti okačeno.</p>
                </div>
              </details>
            </div>

            {(SITE.phone || SITE.email) && (
              <div className="b-help">
                <b>Nisi siguran za veličinu?</b>
                <p>Pozovi nas ili nam piši, pomažemo oko veličine i zamene.</p>
                <div>
                  {SITE.phone && (
                    <a href={phoneHref()}>
                      <IconPhone width={15} height={15} /> {SITE.phone}
                    </a>
                  )}
                  {SITE.email && (
                    <a href={`mailto:${SITE.email}`}>
                      <IconMail width={15} height={15} /> {SITE.email}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {sameCat.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <div className="sec-head">
              <h2 className="sec-title">Slični modeli</h2>
              {cat && (
                <Link href={`/kategorija/${cat.slug}`} className="link-u">
                  Sve: {cat.name}
                </Link>
              )}
            </div>
            <ProductGrid products={sameCat} four />
          </div>
        </section>
      )}

      <Faq items={FAQ_GENERAL} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
