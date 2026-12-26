# Verdi: webshop

Next.js (App Router) prodavnica za verdi.rs, napravljena na osnovu poloairwoman.rs. Font Assistant i boje sa starog Shopify sajta (`app/globals.css`), raspored kategorije i proizvoda po uzoru na superko.rs.

## Pokretanje
```
npm install
npm run dev
```

## Katalog (Supabase)
- `supabase/schema.sql`: proizvodi (jedan proizvod = jedna boja), `variants` (veličine sa zalihom), porudžbine, newsletter, admini, bucket `products`.
- Boje istog modela imaju isti `group_key` i na sajtu se povezuju krugovima boja.
- Svaka slika ima i manju verziju `-m.webp` (720px) za kartice i sličice.
- Kategorije, kontakt, dostava: `lib/site.ts`. Info stranice: `lib/pages.ts`. Blog: `lib/articles.ts`.

## Porudžbine (samo pouzećem)
`app/api/order` proverava cene i zalihu po veličini na serveru, upisuje porudžbinu preko `place_order` (atomski umanjuje zalihu) i šalje mejl adminima i kupcu preko Resend-a.

Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SERVER_SECRET`, `RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_EMAILS`, opciono `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_INSTAGRAM`, `NEXT_PUBLIC_INSTAGRAM_HANDLE`, `NEXT_PUBLIC_HERO_IMAGE`, `NEXT_PUBLIC_NOINDEX=1` (probna adresa).

## Admin
`/admin`: prijava kodom na mejl (adrese iz `private.admins`). Pregled, Porudžbine, Proizvodi (veličine i zaliha, boja, model, oznaka, tabela veličina), Kupci, Raspored, Newsletter.

## Uvoz iz Shopify-a
`scripts/import-step1-admin.js` (Shopify admin) pa `scripts/import-step2-storefront.js` (verdi.rs, ista kartica) uz `supabase/import.sql`. Posle uvoza se privremena funkcija i polisa brišu.

## Stari linkovi
`next.config.ts` preusmerava Shopify adrese (`/products/...`, `/collections/...`, `/pages/...`, `/blogs/...`). Milano pantalone su razdvojene po bojama; stari link vodi na prvu boju.

## Merenje oglasa
Podrazumevano radi Meta Pixel (`lib/pixel.ts`), a kupovina ide i preko Conversions API ako postoji `META_CAPI_TOKEN` (`lib/capi.ts`).

Kad se podese `NEXT_PUBLIC_PRACENJE_URL`, `NEXT_PUBLIC_PRACENJE_KEY` i `PRACENJE_TAJNI_KLJUC` (tajni ključ, samo na serveru), prelazi se na alat za praćenje konverzija:
- pojavljuje se traka za kolačiće; piksel i alat rade tek posle pristanka
- sa servera Meti šalje alat umesto `lib/capi.ts`, sa istim ID-jem kao piksel, pa Meta može da ih broji jednom
- skripta i događaji idu preko `/api/merenje` na našem domenu, a kolačić `_ktv` postavlja naš server
- greška u merenju ne utiče na kupovinu

Povratak na staro: obrisati te tri promenljive i ponovo objaviti sajt.
