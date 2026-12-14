import Link from "next/link";
import { onePerGroup, productsIn, sortProducts } from "@/lib/products";
import { getCatalog } from "@/lib/catalog";
import { CATEGORIES, FAQ_GENERAL } from "@/lib/site";
import { small } from "@/lib/format";
import { Faq, NewsletterSection, ProductGrid, UspStrip } from "@/components/Sections";

export const revalidate = 600;

const HERO = process.env.NEXT_PUBLIC_HERO_IMAGE || "/brand/hero-polo.webp";

export default async function Home() {
  const all = await getCatalog();
  const live = all.filter((p) => p.inStock);
  const featured = onePerGroup(sortProducts(productsIn(live, "izdvajamo"), "preporuceno")).slice(0, 6);
  const newest = onePerGroup(sortProducts(live.filter((p) => !featured.includes(p)), "najnovije")).slice(0, 6);
  const sale = onePerGroup(sortProducts(productsIn(live, "snizeno"), "popust")).slice(0, 6);
  const tiles = CATEGORIES.map((c) => {
    const list = sortProducts(productsIn(live, c.slug), "preporuceno");
    return { c, img: list[0]?.images[0], n: onePerGroup(list).length };
  }).filter((t) => t.img);

  return (
    <>
      <section className="hero">
        <img className="hero-bg" src={HERO} alt="" fetchPriority="high" />
        <div className="hero-shade" />
        <div className="wrap hero-in">
          <p className="hero-eyebrow">Nova kolekcija</p>
          <h1>
            Sportski.
            <br />
            Elegantno.
            <br />
            Bez kompromisa.
          </h1>
          <p className="hero-sub">Udobnost sportskog stila i elegancija svakodnevnog izdanja.</p>
          <Link href="/kategorija/sve" className="btn btn-light">
            Vidi kolekciju →
          </Link>
        </div>
      </section>

      <div className="wrap">
        <UspStrip />
      </div>

      <section className="sec">
        <div className="wrap">
          <div className="tiles">
            {tiles.map(({ c, img, n }) => (
              <Link key={c.slug} href={`/kategorija/${c.slug}`} className="tile">
                <img src={small(img!)} alt="" loading="lazy" />
                <span>
                  <b>{c.name}</b>
                  <small>{n} modela</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <div className="sec-head">
              <h2 className="sec-title">Izdvajamo</h2>
              <Link href="/kategorija/izdvajamo" className="link-u">
                Pogledaj sve
              </Link>
            </div>
            <ProductGrid products={featured} priorityCount={3} />
          </div>
        </section>
      )}

      {newest.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <div className="sec-head">
              <h2 className="sec-title">Najnovije</h2>
              <Link href="/kategorija/novo" className="link-u">
                Pogledaj sve
              </Link>
            </div>
            <ProductGrid products={newest} />
          </div>
        </section>
      )}

      {sale.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <div className="sec-head">
              <h2 className="sec-title">Sniženo</h2>
              <Link href="/kategorija/snizeno" className="link-u">
                Sve akcije
              </Link>
            </div>
            <ProductGrid products={sale} />
          </div>
        </section>
      )}

      <Faq items={FAQ_GENERAL} />
      <NewsletterSection />
    </>
  );
}
