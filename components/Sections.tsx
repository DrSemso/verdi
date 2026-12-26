import { CookieSettings } from "./Tracking";
import Link from "next/link";
import { CATEGORIES, HELP_LINKS, SITE, phoneHref } from "@/lib/site";
import { type Product, discountPct } from "@/lib/products";
import { rsd, small } from "@/lib/format";
import { IconCash, IconInstagram, IconMail, IconPhone, IconReturn, IconTruck } from "./Icons";
import Newsletter from "./Newsletter";

export function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const pct = discountPct(p);
  const href = `/proizvod/${p.slug}`;
  return (
    <article className={`card${p.inStock ? "" : " soldout"}`}>
      <Link href={href} className="card-img" tabIndex={-1} aria-hidden>
        <img src={small(p.images[0])} alt="" loading={priority ? "eager" : "lazy"} width={600} height={800} />
        {p.images[1] && <img className="alt" src={small(p.images[1])} alt="" loading="lazy" width={600} height={800} />}
        <span className="card-badges">
          {p.badge === "bestseller" ? <span className="tag dark">Bestseller</span> : p.isNew ? <span className="tag light">Novo</span> : null}
          {pct > 0 && <span className="tag sale">−{pct}%</span>}
          {!p.inStock && <span className="tag muted">Rasprodato</span>}
        </span>
      </Link>
      <h3 className="card-title">
        <Link href={href}>{p.name}</Link>
      </h3>
      {p.siblings && p.siblings.length > 1 && (
        <div className="card-colors" aria-label="Boje">
          {p.siblings.slice(0, 6).map((s) => (
            <Link key={s.slug} href={`/proizvod/${s.slug}`} title={s.color} aria-label={s.color} className={`dot${s.slug === p.slug ? " on" : ""}`} style={{ background: s.hex ?? "#ccc" }} />
          ))}
          {p.siblings.length > 6 && <span className="more">+{p.siblings.length - 6}</span>}
        </div>
      )}
      {p.variants.length > 1 && (
        <div className="card-sizes" aria-label="Veličine">
          {p.variants.map((v) => (
            <span key={v.size} className={v.stock > 0 ? "" : "out"}>
              {v.size}
            </span>
          ))}
        </div>
      )}
      <div className="card-price">
        <span className={pct ? "now sale" : "now"}>{rsd(p.price)}</span>
        {p.regularPrice && <s>{rsd(p.regularPrice)}</s>}
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0, four }: { products: Product[]; priorityCount?: number; four?: boolean }) {
  return (
    <div className={`grid${four ? " g4" : ""}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

export function UspStrip() {
  return (
    <div className="usp">
      <div className="usp-item">
        <span className="usp-ic">
          <IconCash />
        </span>
        <div>
          <b>Ne plaćaš unapred</b>
          <span>Kurir donese, ti platiš</span>
        </div>
      </div>
      <div className="usp-item">
        <span className="usp-ic">
          <IconReturn />
        </span>
        <div>
          <b>Zamena {SITE.returnDays} dana</b>
          <span>Ako ne odgovara veličina</span>
        </div>
      </div>
      <div className="usp-item">
        <span className="usp-ic">
          <IconTruck />
        </span>
        <div>
          <b>Stiže za {SITE.deliveryDays.replace(" radnih dana", "")} dana</b>
          <span>Besplatno preko {rsd(SITE.freeShippingFrom)}</span>
        </div>
      </div>
    </div>
  );
}

export function Faq({ items, title = "Pre nego što pitaš" }: { items: { q: string; a: string }[]; title?: string }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section className="sec">
      <div className="wrap narrow">
        <h2 className="sec-title">{title}</h2>
        <div className="faq-list">
          {items.map((f) => (
            <details className="acc" key={f.q}>
              <summary>
                {f.q}
                <i aria-hidden />
              </summary>
              <div className="acc-body">
                <p>{f.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </section>
  );
}

export function NewsletterSection() {
  return (
    <section className="sec news">
      <div className="wrap narrow">
        <h2 className="sec-title">Novi modeli i akcije, pre svih</h2>
        <p className="lead">Prijavi se i javljamo ti kad stignu novi modeli i sniženja.</p>
        <Newsletter />
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link href="/" className="wordmark light">
              Verdi
            </Link>
            <p>Muška sportsko-elegantna odeća. Udobnost sportskog stila i elegancija svakodnevnog izdanja.</p>
            <div className="pay">
              <span>Plaćanje pouzećem</span>
              <span>Zamena {SITE.returnDays} dana</span>
            </div>
          </div>
          <div>
            <h4>Kupovina</h4>
            <ul>
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link href={`/kategorija/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
              <li>
                <Link href="/kategorija/snizeno">Sniženo</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Pomoć</h4>
            <ul>
              {HELP_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/o-nama">O nama</Link>
              </li>
              <li>
                <Link href="/saveti">Saveti za muškarce</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Kontakt</h4>
            <ul>
              {SITE.phone && (
                <li>
                  <a href={phoneHref()}>
                    <IconPhone width={14} height={14} className="ii" />
                    {SITE.phone}
                  </a>
                </li>
              )}
              {SITE.email && (
                <li>
                  <a href={`mailto:${SITE.email}`}>
                    <IconMail width={14} height={14} className="ii" />
                    {SITE.email}
                  </a>
                </li>
              )}
              {SITE.instagram && (
                <li>
                  <a href={SITE.instagram} target="_blank" rel="noopener">
                    <IconInstagram width={14} height={14} className="ii" />
                    Instagram {SITE.instagramHandle}
                  </a>
                </li>
              )}
              <li>
                <Link href="/kontakt">Piši nam</Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="foot-legal">
          Cene su u dinarima sa uračunatim PDV-om. Trudimo se da opisi, fotografije i cene budu tačni, ali su moguće greške. Prikazani artikli su deo ponude i ne moraju biti dostupni u svakom
          trenutku.
        </p>
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} Verdi</span>
          <span>
            <Link href="/uslovi-koriscenja">Uslovi korišćenja</Link> · <Link href="/politika-privatnosti">Politika privatnosti</Link>
            <CookieSettings />
          </span>
        </div>
      </div>
    </footer>
  );
}
