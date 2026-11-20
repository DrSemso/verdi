"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MENU, HELP_LINKS, SITE, phoneHref } from "@/lib/site";
import { useCart } from "./CartProvider";
import { IconBag, IconMenu, IconPhone, IconSearch } from "./Icons";
import { num } from "@/lib/format";

function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="sbox"
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        router.push(`/pretraga?q=${encodeURIComponent(q.trim())}`);
        onDone?.();
      }}
    >
      <IconSearch />
      <input type="search" placeholder="Pretraži trenerke, pantalone, džempere…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} aria-label="Pretraga" />
    </form>
  );
}

export default function Header() {
  const { count, setOpen: setCartOpen } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  return (
    <>
      <div className="announce">
        <span>Plaćanje pouzećem: platiš kuriru kad preuzmeš paket</span>
        <span className="dot hide-m">·</span>
        <span className="hide-m">
          Besplatna dostava preko <b>{num(SITE.freeShippingFrom)} RSD</b>
        </span>
      </div>
      <header className="site-header">
        <div className="wrap nav">
          <div className="nav-left">
            <button className="nav-btn" onClick={() => setMenuOpen(true)} aria-label="Otvori meni">
              <IconMenu />
            </button>
            <Link href="/" className="wordmark" aria-label="Verdi, početna">
              Verdi
            </Link>
          </div>
          <nav className="mainmenu" aria-label="Glavni meni">
            <ul>
              {MENU.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} className={m.isSale ? "sale" : undefined} aria-current={pathname === m.href ? "page" : undefined}>
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="nav-right">
            <button className="nav-btn" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen} aria-label="Pretraga">
              <IconSearch />
            </button>
            <button className="nav-btn" onClick={() => setCartOpen(true)} aria-label={`Korpa, ${count} artikala`}>
              <IconBag />
              {count > 0 && <span className="cart-count">{count}</span>}
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="search-pop">
            <div className="wrap">
              <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>

      <div className={`overlay${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)} />
      <aside className={`panel left${menuOpen ? " open" : ""}`} aria-label="Meni" aria-hidden={!menuOpen}>
        <div className="panel-head">
          <span className="wordmark sm">Verdi</span>
          <button className="panel-close" onClick={() => setMenuOpen(false)} aria-label="Zatvori meni">
            ×
          </button>
        </div>
        <div className="mnav-search">
          <SearchBox onDone={() => setMenuOpen(false)} />
        </div>
        <ul className="mnav-links">
          <li>
            <Link href="/kategorija/novo">
              Novo <span className="arr">›</span>
            </Link>
          </li>
          {MENU.map((m) => (
            <li key={m.href}>
              <Link href={m.href} className={m.isSale ? "sale" : undefined}>
                {m.label}
                <span className="arr">›</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mnav-foot">
          {HELP_LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
        {SITE.phone && (
          <a className="mnav-tel" href={phoneHref()}>
            <IconPhone /> {SITE.phone}
          </a>
        )}
      </aside>
    </>
  );
}
