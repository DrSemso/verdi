import Link from "next/link";
import { TrackView } from "@/components/MetaPixel";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { landingFor } from "@/lib/landing";
import { SITE } from "@/lib/site";
import { rsd, small } from "@/lib/format";
import type { Product } from "@/lib/products";
import LandingBuy, { ColorPick, type LpColor } from "@/components/LandingBuy";
import { Faq } from "@/components/Sections";

type Props = { params: Promise<{ group: string }> };

export const revalidate = 600;

async function groupOf(key: string): Promise<Product[]> {
  const all = await getCatalog();
  return all.filter((p) => (p.groupKey || p.slug) === key).sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.rank - b.rank);
}

export async function generateStaticParams() {
  const all = await getCatalog();
  return [...new Set(all.map((p) => p.groupKey || p.slug))].map((group) => ({ group }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { group } = await params;
  const list = await groupOf(group);
  if (!list.length) return {};
  const lp = landingFor(group, list);
  return {
    title: lp.title,
    description: `${lp.promise} ${rsd(list[0].price)}, plaćanje pouzećem.`,
    alternates: { canonical: `/model/${group}` },
    openGraph: { images: [list[0].images[0]], title: lp.title },
  };
}

export default async function ModelLanding({ params }: Props) {
  const { group } = await params;
  const list = await groupOf(group);
  if (!list.length) notFound();
  const lp = landingFor(group, list);
  const colors: LpColor[] = list.map((p) => ({
    slug: p.slug,
    name: p.name,
    color: p.color || p.name,
    hex: p.colorHex,
    images: p.images,
    video: p.video ?? null,
    variants: p.variants,
    price: p.price,
    regularPrice: p.regularPrice,
    sizeMatrix: p.sizeMatrix,
  }));
  const free = rsd(SITE.freeShippingFrom);
  const trust = ["Plaćanje pouzećem, kad preuzmeš paket", `Zamena veličine u roku od ${SITE.returnDays} dana`, `Dostava ${SITE.deliveryDays}, besplatna preko ${free}`];
  // Detaljne fotografije: druga i treća slika prvih boja
  const details = list.flatMap((p) => p.images.slice(1, 3)).slice(0, 4);
  const sizes = [...new Set(list.flatMap((p) => p.variants.map((v) => v.size)))];

  return (
    <div className="lp">
      <TrackView ids={list.map((p) => p.slug)} value={list[0].price} name={lp.title} />
      <LandingBuy title={lp.title} eyebrow={lp.eyebrow} promise={lp.promise} colors={colors} trust={trust} />

      {colors.length > 1 && (
        <section className="lp-sec">
          <div className="wrap">
            <div className="lp-head">
              <h2>{colors.length} boje, isti kroj</h2>
              <p>Izaberi nijansu koja ti se uklapa u garderober.</p>
            </div>
            <div className="lp-grid">
              {colors.map((c) => {
                const ok = c.variants.some((v) => v.stock > 0);
                return (
                  <ColorPick key={c.slug} slug={c.slug} className={`lp-tile${ok ? "" : " out"}`}>
                    <span className="lp-tile-img">
                      <img src={small(c.images[0])} alt={`${lp.title}, ${c.color}`} loading="lazy" width={600} height={800} />
                    </span>
                    <span className="lp-tile-t">
                      <b>{c.color}</b>
                      <em>{ok ? "Izaberi" : "Rasprodato"}</em>
                    </span>
                  </ColorPick>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {lp.benefits.length > 0 && (
        <section className="lp-sec lp-why">
          <div className="wrap">
            <div className="lp-benefits">
              {lp.benefits.map((b, i) => (
                <div key={b.t}>
                  <span className="lp-num">0{i + 1}</span>
                  <h3>{b.t}</h3>
                  <p>{b.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {details.length >= 2 && (
        <section className="lp-sec">
          <div className="wrap lp-editorial">
            {details.map((src) => (
              <img key={src} src={src} alt="" loading="lazy" />
            ))}
          </div>
        </section>
      )}

      <section className="lp-sec lp-steps-sec">
        <div className="wrap">
          <div className="lp-head">
            <h2>Kako poručuješ</h2>
            <p>Bez registracije i bez plaćanja unapred.</p>
          </div>
          <ol className="lp-steps">
            <li>
              <b>Izaberi boju i veličinu</b>
              <span>Nisi siguran? Klikni „Koji je moj broj?“ i unesi visinu i kilažu.</span>
            </li>
            <li>
              <b>Unesi adresu i telefon</b>
              <span>Traje manje od minuta. Javljamo se ako nešto treba da proverimo.</span>
            </li>
            <li>
              <b>Platiš kuriru</b>
              <span>Paket stiže za {SITE.deliveryDays}. Ako veličina ne odgovara, menjamo je.</span>
            </li>
          </ol>
          <p className="lp-sizes-note">Dostupne veličine: {sizes.join(" · ")}</p>
        </div>
      </section>

      <Faq items={lp.faq} title="Pitanja pre kupovine" />

      <section className="lp-final">
        <div className="wrap narrow">
          <h2>{lp.title}</h2>
          <p>
            {rsd(list[0].price)}
            {list[0].regularPrice && <s>{rsd(list[0].regularPrice)}</s>} · plaćanje pouzećem
          </p>
          <a href="#kupi" className="btn btn-light">
            Izaberi svoju boju
          </a>
          <p className="lp-back">
            <Link href={`/proizvod/${list[0].slug}`}>Detaljan opis proizvoda</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
