import { CATEGORIES, COLLECTIONS, colorHex, type Category } from "./site";

export type Variant = { size: string; stock: number };

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: string;
  color: string | null;
  colorHex: string | null;
  groupKey: string | null;
  /** stari Shopify handle (za preusmerenja sa /products/...) */
  oldSlug?: string | null;
  price: number;
  regularPrice: number | null;
  images: string[];
  /** video (mp4) za galeriju, opciono */
  video?: string | null;
  description: string;
  summary: string;
  sizeMatrix: string | null;
  badge: "bestseller" | "novo" | null;
  featured: boolean;
  rank: number;
  createdAt: string;
  variants: Variant[];
  inStock: boolean;
  isNew?: boolean;
  /** Ostale boje istog modela (uključuje i ovaj proizvod). */
  siblings?: Swatch[];
};

export type Swatch = { slug: string; color: string; hex: string | null; image: string; inStock: boolean };

/** Koliko najnovijih proizvoda nosi oznaku "Novo" ako nije ručno postavljena. */
const NEW_COUNT = 12;

export function newIds(all: Product[]) {
  return new Set(
    [...all]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .slice(0, NEW_COUNT)
      .map((p) => p.id),
  );
}

export function discountPct(p: Pick<Product, "price" | "regularPrice">) {
  if (!p.regularPrice || p.regularPrice <= p.price) return 0;
  return Math.round((1 - p.price / p.regularPrice) * 100);
}

export function getCategory(slug: string): Category | undefined {
  return [...CATEGORIES, ...COLLECTIONS].find((c) => c.slug === slug);
}

/** Poredak veličina: slova pa brojevi. */
const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "5XL"];
export function sizeOrder(a: string, b: string) {
  const ia = LETTERS.indexOf(a.toUpperCase());
  const ib = LETTERS.indexOf(b.toUpperCase());
  if (ia >= 0 && ib >= 0) return ia - ib;
  const na = parseFloat(a);
  const nb = parseFloat(b);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.localeCompare(b);
}

export type Filters = { velicina?: string; akcija?: boolean };

export function productsIn(all: Product[], slug: string): Product[] {
  if (slug === "novo") return all.filter((p) => p.isNew);
  if (slug === "snizeno") return all.filter((p) => discountPct(p) > 0);
  if (slug === "izdvajamo") return all.filter((p) => p.featured);
  if (slug === "sve") return all;
  return all.filter((p) => p.category === slug);
}

export function applyFilters(list: Product[], f: Filters) {
  return list.filter((p) => {
    if (f.akcija && !discountPct(p)) return false;
    if (f.velicina && !p.variants.some((v) => v.size === f.velicina && v.stock > 0)) return false;
    return true;
  });
}

export function sizesIn(list: Product[]) {
  const s = new Set<string>();
  list.forEach((p) => p.variants.forEach((v) => s.add(v.size)));
  return [...s].sort(sizeOrder);
}

export type SortKey = "preporuceno" | "najnovije" | "cena-rastuce" | "cena-opadajuce" | "popust";

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "preporuceno", label: "Preporučeno" },
  { key: "najnovije", label: "Najnovije" },
  { key: "cena-rastuce", label: "Cena: od najniže" },
  { key: "cena-opadajuce", label: "Cena: od najviše" },
  { key: "popust", label: "Najveći popust" },
];

export function sortProducts(list: Product[], sort: SortKey) {
  const l = [...list];
  const sold = (a: Product, b: Product) => Number(b.inStock) - Number(a.inStock);
  switch (sort) {
    case "cena-rastuce":
      return l.sort((a, b) => sold(a, b) || a.price - b.price);
    case "cena-opadajuce":
      return l.sort((a, b) => sold(a, b) || b.price - a.price);
    case "najnovije":
      return l.sort((a, b) => sold(a, b) || b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
    case "popust":
      return l.sort((a, b) => sold(a, b) || discountPct(b) - discountPct(a));
    default:
      // Raspored iz admina, izdvojeni napred, rasprodato na kraj
      return l.sort((a, b) => sold(a, b) || Number(b.featured) - Number(a.featured) || a.rank - b.rank);
  }
}

/** Na listama prikazujemo jednu boju po modelu: prvu dostupnu po rasporedu. */
export function onePerGroup(list: Product[]) {
  const seen = new Set<string>();
  return list.filter((p) => {
    if (!p.groupKey) return true;
    if (seen.has(p.groupKey)) return false;
    seen.add(p.groupKey);
    return true;
  });
}

/** Povezuje boje istog modela. */
export function attachSiblings(all: Product[]): Product[] {
  const groups = new Map<string, Product[]>();
  all.forEach((p) => {
    if (!p.groupKey) return;
    const g = groups.get(p.groupKey) ?? [];
    g.push(p);
    groups.set(p.groupKey, g);
  });
  return all.map((p) => {
    const g = p.groupKey ? groups.get(p.groupKey) : undefined;
    if (!g || g.length < 2) return p;
    return {
      ...p,
      siblings: g
        .slice()
        .sort((a, b) => a.rank - b.rank || a.id - b.id)
        .map((x) => ({ slug: x.slug, color: x.color || x.name, hex: x.colorHex ?? colorHex(x.color), image: x.images[0], inStock: x.inStock })),
    };
  });
}

export function related(all: Product[], p: Product, n = 4): Product[] {
  const same = onePerGroup(all.filter((x) => x.category === p.category && x.id !== p.id && x.groupKey !== p.groupKey && x.inStock));
  same.sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price) || a.rank - b.rank);
  return same.slice(0, n);
}

export function norm(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "dj");
}

export function search(all: Product[], q: string): Product[] {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const cat = (s: string) => CATEGORIES.find((c) => c.slug === s)?.title ?? s;
  return all.filter((p) => {
    const hay = norm(`${p.name} ${cat(p.category)} ${p.color ?? ""} ${p.summary}`);
    return terms.every((t) => hay.includes(t));
  });
}

export function summaryOf(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
}

/** Tabela veličina iz baze: 7 redova (visine) x 6 kolona (kilaže). */
export const MATRIX_HEIGHTS = ["165", "170", "175", "180", "185", "190", "200"];
export const MATRIX_WEIGHTS = ["55-65", "65-75", "75-85", "85-95", "95-105", "105-110"];
export function parseMatrix(raw: string | null): string[][] | null {
  if (!raw?.trim()) return null;
  const rows = raw
    .trim()
    .split(/\r?\n/)
    .map((r) => r.split(",").map((c) => c.trim()));
  return rows.length ? rows : null;
}
