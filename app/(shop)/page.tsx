import Link from "next/link";
import { onePerGroup, productsIn, sortProducts, type Product } from "@/lib/products";
import { getCatalog } from "@/lib/catalog";
import { CATEGORIES, FAQ_GENERAL, SITE } from "@/lib/site";
import { num, small } from "@/lib/format";
import { landingKeys, landingFor } from "@/lib/landing";
import { Faq, NewsletterSection, ProductGrid } from "@/components/Sections";

export const revalidate = 600;

const HERO = process.env.NEXT_PUBLIC_HERO_IMAGE;

export default async function Home() {
  const all = await getCatalog();
  const live = all.filter((p) => p.inStock);

  // Polo kolekcija: jedan blok po modelu (landing stranica), sa svim bojama
  const polo = landingKeys()
    .map((key) => {
      const group = live.filter((p) => p.groupKey === key);
      if (!group.length) return null;
      const lp = landingFor(key, group);
      return { key, title: lp.title, first: group[0], colors: group };
    })
    .filter(Boolean) as { key: string; title: string; first: Product; colors: Product[] }[];
  const poloKeys = new Set(polo.map((m) => m.key));
  const heroImg = HERO || polo[0]?.first.images[0] || live[0]?.images[0];
  const from = Math.min(...(polo.length ? polo.flatMap((m) => m.colors) : live).map((p) => p.price));

  const notPolo = (p: Product) => !p.groupKey || !poloKeys.has(p.groupKey);
  const best = onePerGroup(sortProducts(live.filter(notPolo), "preporuceno")).slice(0, 8);
  const sale = onePerGroup(sortProducts(productsIn(live, "snizeno").filter(notPolo), "popust")).slice(0, 4);
  const tiles = CATEGORIES.map((c) => {
    const list = sortProducts(productsIn(live, c.slug), "preporuceno");
    return { c, img: list.find(notPolo)?.images[0] ?? list[0]?.images[0], n: onePerGroup(list).length };
  }).filter((t) => t.img);
  const fs = num(SITE.freeShippingFrom);

  return (
    <>
      <section className="hp-hero">
        <div className="hp-hero-text">
          <p className="hp-eyebrow">Nova polo kolekcija · kašmir i pamuk</p>
          <h1>
            Mekano.
            <br />
            Uredno.
            <br />
            Svaki dan.
          </h1>
          <p className="hp-sub">
            Polo džemperi u tri kroja i dvanaest boja, od {num(from)} RSD. Plaćaš kuriru kad stigne.
          </p>
          <div className="hp-ctas">
            <Link href={polo[0] ? `/model/${polo[0].key}` : "/kategorija/dzemperi"} className="btn">
              Pogledaj polo džempere
            </Link>
            <Link href="/kategorija/sve" className="link-u">
              Cela kolekcija
            </Link>
          </div>
        </div>
        {heroImg && (
          <div className="hp-hero-img">
            <img src={heroImg} alt="Verdi polo džemper" fetchPriority="high" />
          </div>
        )}
      </section>

      <div className="hp-usp">
        <div className="wrap">
          <span>Plaćanje pouzećem</span>
          <span>Zamena veličine {SITE.returnDays} dana</span>
          <span>Besplatna dostava preko {fs} RSD</span>
        </div>
      </div>

      {polo.length > 0 && (
        <section className="hp-sec">
          <div className="wrap">
            <div className="hp-head">
              <p className="hp-eyebrow">Polo kolekcija</p>
              <h2>Tri kroja, jedan osećaj</h2>
            </div>
            <div className="hp-models">
              {polo.map((m) => (
                <Link key={m.key} href={`/model/${m.key}`} className="hp-model">
                  <div className="hp-model-img">
                    <img src={small(m.first.images[0])} alt={m.title} loading="lazy" />
                    {m.first.images[1] && <img className="alt" src={small(m.first.images[1])} alt="" loading="lazy" />}
                  </div>
                  <div className="hp-model-meta">
                    <h3>{m.title}</h3>
                    <p>
                      {m.colors.length} boje · {num(m.first.price)} RSD
                      {m.first.regularPrice && <s>{num(m.first.regularPrice)}</s>}
                    </p>
                    <span className="hp-dots">
                      {m.colors.map((c) => (
                        <i key={c.slug} style={c.colorHex ? { background: c.colorHex } : undefined} title={c.color ?? ""} />
                      ))}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="hp-sec hp-cats-sec">
          <div className="wrap hp-cats">
            {tiles.map(({ c, img, n }) => (
              <Link key={c.slug} href={`/kategorija/${c.slug}`} className="hp-cat">
                <img src={small(img!)} alt="" loading="lazy" />
                <span>
                  <b>{c.name}</b>
                  <small>{n} modela →</small>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {best.length > 0 && (
        <section className="hp-sec">
          <div className="wrap">
            <div className="hp-head hp-head-row">
              <h2>Najtraženije</h2>
              <Link href="/kategorija/sve" className="link-u">
                Pogledaj sve
              </Link>
            </div>
            <ProductGrid products={best} four />
          </div>
        </section>
      )}

      <section className="hp-promise">
        <div className="wrap hp-promise-in">
          <div>
            <p className="hp-eyebrow">Kupovina bez rizika</p>
            <h2>Prvo probaš, pa plaćaš.</h2>
          </div>
          <ul>
            <li>
              <b>Pouzećem</b>
              <span>Ništa ne plaćaš unapred, kuriru tek kad preuzmeš paket.</span>
            </li>
            <li>
              <b>{SITE.returnDays} dana za zamenu</b>
              <span>Ne odgovara veličina? Menjamo brzo i bez komplikacija.</span>
            </li>
            <li>
              <b>Stiže za {SITE.deliveryDays}</b>
              <span>Kurirskom službom sa praćenjem, besplatno preko {fs} RSD.</span>
            </li>
          </ul>
        </div>
      </section>

      {sale.length > 0 && (
        <section className="hp-sec">
          <div className="wrap">
            <div className="hp-head hp-head-row">
              <h2>Sniženo</h2>
              <Link href="/kategorija/snizeno" className="link-u">
                Sve akcije
              </Link>
            </div>
            <ProductGrid products={sale} four />
          </div>
        </section>
      )}

      <Faq items={FAQ_GENERAL} />
      <NewsletterSection />
    </>
  );
}
