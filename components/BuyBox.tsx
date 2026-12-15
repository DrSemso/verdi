"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import { rsd } from "@/lib/format";
import type { Swatch, Variant } from "@/lib/products";
import SizeGuide from "./SizeGuide";

type Props = {
  slug: string;
  name: string;
  price: number;
  regularPrice: number | null;
  image: string;
  color: string | null;
  variants: Variant[];
  siblings?: Swatch[];
  sizeMatrix: string | null;
  fitNote?: string;
};

export default function BuyBox(p: Props) {
  const { add } = useCart();
  const only = p.variants.length === 1 ? p.variants[0].size : "";
  const [size, setSizeRaw] = useState(only);
  // Izabrana veličina ostaje kad kupac pređe na drugu boju (drugu stranicu).
  const setSize = (s: string) => {
    setSizeRaw(s);
    try {
      sessionStorage.setItem("verdi:size", s);
    } catch {}
  };
  useEffect(() => {
    if (only) return;
    try {
      const last = sessionStorage.getItem("verdi:size");
      if (last && p.variants.some((x) => x.size === last && x.stock > 0)) setSizeRaw(last);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [nudge, setNudge] = useState(false);
  const [guide, setGuide] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const v = p.variants.find((x) => x.size === size);
  const anyStock = p.variants.some((x) => x.stock > 0);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function buy() {
    if (!v || v.stock <= 0) {
      setNudge(true);
      sizesRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      setTimeout(() => setNudge(false), 900);
      return;
    }
    add({ key: `${p.slug}|${v.size}`, slug: p.slug, size: v.size, name: p.name, price: p.price, regularPrice: p.regularPrice, image: p.image, max: v.stock });
  }

  const label = !anyStock ? "Rasprodato" : v ? "Dodaj u korpu" : "Izaberi veličinu";

  return (
    <>
      {p.siblings && p.siblings.length > 1 && (
        <div className="opt">
          <p className="opt-lab">
            Boja: <span>{p.color}</span>
          </p>
          <div className="swatches">
            {p.siblings.map((s) => (
              <Link
                key={s.slug}
                href={`/proizvod/${s.slug}`}
                className={`sw${s.slug === p.slug ? " on" : ""}${s.inStock ? "" : " out"}`}
                title={s.color}
                aria-label={s.color}
                aria-current={s.slug === p.slug ? "true" : undefined}
                style={{ background: s.hex ?? "#ccc" }}
                scroll={false}
                replace
              />
            ))}
          </div>
        </div>
      )}

      <div className={`opt${nudge ? " nudge" : ""}`} ref={sizesRef}>
        <p className="opt-lab">
          Veličina: <span>{size || "—"}</span>
        </p>
        <div className="sizes">
          {p.variants.map((x) => (
            <button key={x.size} className={`${x.size === size ? "on" : ""}${x.stock > 0 ? "" : " out"}`} disabled={x.stock <= 0} onClick={() => setSize(x.size)} aria-pressed={x.size === size}>
              {x.size}
            </button>
          ))}
        </div>
        <p className="fit">
          {p.fitNote && <span>{p.fitNote} </span>}
          <button className="link-u" onClick={() => setGuide(true)}>
            Koji je moj broj?
          </button>
        </p>
        {v && v.stock > 0 && v.stock <= 3 && <p className="stock-left">{v.stock === 1 ? "Poslednji komad u ovoj veličini" : `Još samo ${v.stock} komada u ovoj veličini`}</p>}
      </div>

      <div ref={ctaRef}>
        <button className={`btn btn-cta btn-block${v ? "" : " ghosty"}`} onClick={buy} disabled={!anyStock}>
          {label}
        </button>
      </div>

      <div className={`sticky-bar${showBar && anyStock ? " show" : ""}`} aria-hidden={!showBar}>
        <div className="sb-info">
          <img src={p.image} alt="" />
          <div>
            <b>{p.name}</b>
            <span className={p.regularPrice ? "sale" : ""}>
              {rsd(p.price)}
              {size && ` · ${size}`}
            </span>
          </div>
        </div>
        <button className="btn btn-cta" onClick={buy} tabIndex={showBar ? 0 : -1}>
          {v ? "Dodaj u korpu" : "Izaberi veličinu"}
        </button>
      </div>

      {guide && (
        <SizeGuide
          matrix={p.sizeMatrix}
          variants={p.variants}
          onPick={(s) => {
            setSize(s);
            setGuide(false);
          }}
          onClose={() => setGuide(false)}
        />
      )}
    </>
  );
}
