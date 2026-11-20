"use client";

import Link from "next/link";
import { useCart, type CartLine } from "./CartProvider";
import { rsd, small } from "@/lib/format";
import { SITE } from "@/lib/site";

export function shippingFor(subtotal: number) {
  return subtotal >= SITE.freeShippingFrom || subtotal === 0 ? 0 : SITE.shippingPrice;
}

export function FreeShipBar({ subtotal }: { subtotal: number }) {
  const left = SITE.freeShippingFrom - subtotal;
  const pct = Math.min(100, (subtotal / SITE.freeShippingFrom) * 100);
  return (
    <div className="cd-ship">
      <p>
        {left > 0 ? (
          <>
            Još <b>{rsd(left)}</b> do besplatne dostave
          </>
        ) : (
          <>
            <b>Besplatna dostava</b> za ovu porudžbinu
          </>
        )}
      </p>
      <div className="cd-bar">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartItem({ l, onNav }: { l: CartLine; onNav?: () => void }) {
  const { setQty, remove } = useCart();
  return (
    <div className="cd-item">
      <img src={small(l.image)} alt="" />
      <div className="info">
        <h4>
          <Link href={`/proizvod/${l.slug}`} onClick={onNav}>
            {l.name}
          </Link>
        </h4>
        <span className="cd-size">Veličina: {l.size}</span>
        <div className="pr">
          <span className={l.regularPrice ? "sale" : ""}>{rsd(l.price)}</span>
          {l.regularPrice && <s>{rsd(l.regularPrice)}</s>}
        </div>
        <div className="row">
          <div className="cd-qty">
            <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Smanji količinu">
              −
            </button>
            <span>{l.qty}</span>
            <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label="Povećaj količinu" disabled={l.max != null && l.qty >= l.max}>
              +
            </button>
          </div>
          <button type="button" className="rm" onClick={() => remove(l.key)}>
            Ukloni
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { lines, open, setOpen, subtotal, count } = useCart();
  return (
    <>
      <div className={`overlay${open ? " open" : ""}`} onClick={() => setOpen(false)} />
      <aside className={`panel right${open ? " open" : ""}`} aria-label="Korpa" aria-hidden={!open}>
        <div className="panel-head">
          <span className="ttl">Korpa ({count})</span>
          <button className="panel-close" onClick={() => setOpen(false)} aria-label="Zatvori korpu">
            ×
          </button>
        </div>
        {lines.length > 0 && <FreeShipBar subtotal={subtotal} />}
        <div className="cd-items">
          {lines.length === 0 ? (
            <div className="cd-empty">
              <p>Korpa je prazna.</p>
              <Link href="/kategorija/sve" className="btn" onClick={() => setOpen(false)}>
                Pogledaj kolekciju
              </Link>
            </div>
          ) : (
            lines.map((l) => <CartItem key={l.key} l={l} onNav={() => setOpen(false)} />)
          )}
        </div>
        {lines.length > 0 && (
          <div className="cd-foot">
            <div className="cd-total">
              <span>Ukupno</span>
              <b>{rsd(subtotal)}</b>
            </div>
            <Link href="/korpa" className="btn btn-cta btn-block" onClick={() => setOpen(false)}>
              Nastavi na poručivanje
            </Link>
            <p className="cd-note">Plaćanje pouzećem: prvo preuzmeš paket, pa platiš.</p>
          </div>
        )}
      </aside>
    </>
  );
}
