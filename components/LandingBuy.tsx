"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { rsd, small } from "@/lib/format";
import type { Variant } from "@/lib/products";
import SizeGuide from "./SizeGuide";
import { MainMedia, ThumbMedia, isVideo, withVideo } from "./MediaView";

export type LpColor = {
  slug: string;
  name: string;
  color: string;
  hex: string | null;
  images: string[];
  video?: string | null;
  variants: Variant[];
  price: number;
  regularPrice: number | null;
  sizeMatrix: string | null;
};

/** Gornji deo prodajne stranice: slika boje, izbor boje i veličine, korpa. */
export default function LandingBuy({ title, eyebrow, promise, colors, trust }: { title: string; eyebrow: string; promise: string; colors: LpColor[]; trust: string[] }) {
  const { add } = useCart();
  const router = useRouter();
  const first = Math.max(0, colors.findIndex((c) => c.variants.some((v) => v.stock > 0)));
  const multi = colors.length > 1;
  // Dok kupac ne izabere boju, galerija prikazuje slike svih boja;
  // izabrana boja prati sliku koja se gleda.
  const [picked, setPicked] = useState(!multi);
  const [chosen, setChosen] = useState(first);
  const [img, setImg] = useState(0);
  const touch = useRef<number | null>(null);
  const items = useMemo(() => {
    if (picked) return withVideo(colors[chosen].images, colors[chosen].video).map((m) => ({ m, ci: chosen }));
    const order = [first, ...colors.map((_, i) => i).filter((i) => i !== first)];
    const out: { m: string; ci: number }[] = order.map((i) => ({ m: colors[i].images[0], ci: i }));
    for (const i of order) withVideo(colors[i].images, colors[i].video).slice(1).forEach((m) => out.push({ m, ci: i }));
    return out;
  }, [picked, chosen, colors, first]);
  const cur = items[Math.min(img, items.length - 1)];
  const ci = picked ? chosen : cur.ci;
  const [size, setSizeRaw] = useState("");
  const setSize = (x: string) => {
    setSizeRaw(x);
    try {
      if (x) sessionStorage.setItem("verdi:size", x);
    } catch {}
  };
  useEffect(() => {
    try {
      const last = sessionStorage.getItem("verdi:size");
      if (last && colors[first].variants.some((x) => x.size === last && x.stock > 0)) setSizeRaw(last);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [nudge, setNudge] = useState(false);
  const [nudgeColor, setNudgeColor] = useState(false);
  const [guide, setGuide] = useState(false);
  const [bar, setBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  const c = colors[ci];
  const go = (d: number) => setImg((x) => (x + d + items.length) % items.length);
  const v = c.variants.find((x) => x.size === size);
  const anyStock = c.variants.some((x) => x.stock > 0);
  const pct = c.regularPrice ? Math.round((1 - c.price / c.regularPrice) * 100) : 0;

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Boju biramo i iz mreže boja niže na stranici.
  useEffect(() => {
    const pick = (e: Event) => {
      const i = colors.findIndex((x) => x.slug === (e as CustomEvent<string>).detail);
      if (i >= 0) choose(i);
      document.getElementById("kupi")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("lp-color", pick);
    return () => window.removeEventListener("lp-color", pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colors]);

  function choose(i: number) {
    setPicked(true);
    setChosen(i);
    setImg(0);
    const still = colors[i].variants.find((x) => x.size === size && x.stock > 0);
    if (!still) setSize("");
  }

  function buy(goCheckout: boolean) {
    if (!picked) {
      setNudgeColor(true);
      document.getElementById("lp-colors")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setNudgeColor(false), 900);
      return;
    }
    if (!v || v.stock <= 0) {
      setNudge(true);
      document.getElementById("lp-sizes")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => setNudge(false), 900);
      return;
    }
    add({ key: `${c.slug}|${v.size}`, slug: c.slug, size: v.size, name: `${title} – ${c.color}`, price: c.price, regularPrice: c.regularPrice, image: c.images[0], max: v.stock }, 1, !goCheckout);
    if (goCheckout) router.push("/korpa");
  }

  return (
    <section className="lp-hero" id="kupi">
      <div className="wrap lp-hero-in">
        <div className="lp-media">
          <div
            className="lp-main"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current === null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
              touch.current = null;
            }}
          >
            {pct > 0 && <span className="lp-off">−{pct}%</span>}
            <MainMedia m={cur.m} alt={`${title}, ${c.color}`} priority={img === 0} />
            {items.length > 1 && (
              <>
                <button className="g-nav prev" onClick={() => go(-1)} aria-label="Prethodna slika">
                  ‹
                </button>
                <button className="g-nav next" onClick={() => go(1)} aria-label="Sledeća slika">
                  ›
                </button>
                <span className="g-count">
                  {img + 1} / {items.length}
                </span>
              </>
            )}
          </div>
          {multi && picked && (
            <button className="lp-allcolors" onClick={() => (setPicked(false), setImg(0))}>
              Prikaži slike svih boja
            </button>
          )}
          {items.length > 1 && (
            <div className="lp-thumbs">
              {items.map((x, k) => (
                <button key={x.m + k} className={k === img ? "on" : ""} onClick={() => setImg(k)} aria-label={isVideo(x.m) ? "Video" : `Slika ${k + 1}, ${colors[x.ci].color}`}>
                  <ThumbMedia m={x.m} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lp-buy">
          <p className="lp-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lp-promise">{promise}</p>

          <div className="lp-price">
            <span className="now">{rsd(c.price)}</span>
            {c.regularPrice && (
              <>
                <s>{rsd(c.regularPrice)}</s>
                <span className="lp-save">Ušteda {rsd(c.regularPrice - c.price)}</span>
              </>
            )}
          </div>

          <div className={`lp-opt${nudgeColor ? " nudge" : ""}`} id="lp-colors">
            <p className="lp-lab">
              Boja <span>{picked ? c.color : "izaberi"}</span>
            </p>
            <div className="lp-colors">
              {colors.map((x, i) => {
                const ok = x.variants.some((y) => y.stock > 0);
                return (
                  <button key={x.slug} className={`${picked && i === ci ? "on" : ""}${ok ? "" : " out"}`} onClick={() => choose(i)} aria-pressed={picked && i === ci} title={x.color}>
                    <img src={small(x.images[0])} alt="" loading="lazy" />
                    <span>{x.color}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`lp-opt${nudge ? " nudge" : ""}`} id="lp-sizes">
            <p className="lp-lab">
              Veličina <span>{size || "izaberi"}</span>
              <button className="lp-guide" onClick={() => setGuide(true)}>
                Koji je moj broj?
              </button>
            </p>
            <div className="sizes">
              {c.variants.map((x) => (
                <button key={x.size} className={`${x.size === size ? "on" : ""}${x.stock > 0 ? "" : " out"}`} disabled={x.stock <= 0} onClick={() => setSize(x.size)} aria-pressed={x.size === size}>
                  {x.size}
                </button>
              ))}
            </div>
            {v && v.stock > 0 && v.stock <= 3 && <p className="stock-left">{v.stock === 1 ? "Poslednji komad u ovoj veličini" : `Još samo ${v.stock} komada u ovoj veličini`}</p>}
          </div>

          <div className="lp-ctas" ref={ctaRef}>
            <button className="btn btn-cta btn-block" onClick={() => buy(true)} disabled={!anyStock}>
              {!anyStock ? "Rasprodato u ovoj boji" : v ? `Poruči · ${rsd(c.price)}` : "Izaberi veličinu"}
            </button>
            {anyStock && (
              <button className="btn btn-outline btn-block" onClick={() => buy(false)}>
                Dodaj u korpu
              </button>
            )}
          </div>

          <ul className="lp-trust">
            {trust.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={`sticky-bar lp-bar${bar && anyStock ? " show" : ""}`} aria-hidden={!bar}>
        <div className="sb-info">
          <img src={small(c.images[0])} alt="" />
          <div>
            <b>{c.color}</b>
            <span>
              {rsd(c.price)}
              {size && ` · ${size}`}
            </span>
          </div>
        </div>
        <button className="btn btn-cta" onClick={() => buy(true)} tabIndex={bar ? 0 : -1}>
          {v ? "Poruči" : "Izaberi veličinu"}
        </button>
      </div>

      {guide && (
        <SizeGuide
          matrix={c.sizeMatrix}
          variants={c.variants}
          onPick={(s) => {
            setSize(s);
            setGuide(false);
          }}
          onClose={() => setGuide(false)}
        />
      )}
    </section>
  );
}

/** Pločica boje niže na stranici: bira boju gore i vraća na kupovinu. */
export function ColorPick({ slug, children, className }: { slug: string; children: React.ReactNode; className?: string }) {
  return (
    <button className={className} onClick={() => window.dispatchEvent(new CustomEvent("lp-color", { detail: slug }))}>
      {children}
    </button>
  );
}
