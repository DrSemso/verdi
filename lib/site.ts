export const SITE = {
  name: "Verdi",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://verdi.rs",
  /** Kontakt: telefon se prikazuje samo ako je upisan. */
  phone: process.env.NEXT_PUBLIC_PHONE || "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM || "",
  instagramHandle: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE || "",
  /** Cena dostave ispod praga za besplatnu dostavu (RSD). */
  shippingPrice: 400,
  /** Prag za besplatnu dostavu (RSD). */
  freeShippingFrom: 7990,
  deliveryDays: "3–5 radnih dana",
  returnDays: 15,
};

export const phoneHref = () => (SITE.phone ? `tel:${SITE.phone.replace(/[^\d+]/g, "")}` : "");

export type Category = {
  slug: string;
  name: string; // naziv u meniju
  title: string; // H1 na stranici kategorije
  description: string;
  /** Stari Shopify handle kolekcije, za preusmerenja. */
  shopify?: string;
};

export const CATEGORIES: Category[] = [
  {
    slug: "komplet-trenerke",
    name: "Komplet trenerke",
    title: "Muške komplet trenerke",
    description: "Gornji i donji deo u istom tonu: udobno za svaki dan, a dovoljno uredno za grad.",
    shopify: "muske-komplet-trenerke",
  },
  {
    slug: "pantalone",
    name: "Pantalone",
    title: "Muške pantalone",
    description: "Elegantne pantalone od elastičnih materijala. Uredan kroj za posao, udobnost trenerke za ceo dan.",
    shopify: "muske-pantalone",
  },
  {
    slug: "dzeparke",
    name: "Džeparke",
    title: "Muške džeparke",
    description: "Kargo pantalone sa bočnim džepovima, za ležeran i praktičan svakodnevni stil.",
    shopify: "dzeparke",
  },
  {
    slug: "dzemperi",
    name: "Džemperi",
    title: "Muški džemperi",
    description: "Topli i mekani džemperi koji se lako kombinuju uz farmerke, pantalone i košulje.",
    shopify: "muski-dzemperi",
  },
  {
    slug: "majice",
    name: "Majice",
    title: "Muške majice",
    description: "Osnovni komadi garderobe u bojama koje se slažu sa svime.",
    shopify: "muske-majice",
  },
  {
    slug: "farmerice",
    name: "Farmerice",
    title: "Muške farmerice",
    description: "Farmerice modernog kroja koje dobro sede i dugo traju.",
    shopify: "muske-farmerice",
  },
  {
    slug: "jakne",
    name: "Prolećne jakne",
    title: "Muške prolećne jakne",
    description: "Lagane jakne za prelazni period, od sportskih do elegantnijih modela.",
    shopify: "muske-prolecne-jakne",
  },
  {
    slug: "kosulje",
    name: "Košulje",
    title: "Muške košulje",
    description: "Košulje koje nose i odelo i farmerke, za posao i za izlazak.",
    shopify: "muske-kosulje",
  },
  {
    slug: "bermude",
    name: "Bermude",
    title: "Muške bermude",
    description: "Udobne bermude za leto, grad i odmor.",
    shopify: "bermude",
  },
];

/** Posebne kolekcije (računaju se iz kataloga, nisu kategorije u bazi). */
export const COLLECTIONS: Category[] = [
  { slug: "novo", name: "Novo", title: "Novo u ponudi", description: "Najnoviji modeli, tek stigli.", shopify: "novo" },
  { slug: "snizeno", name: "Sniženo", title: "Sniženo", description: "Omiljeni modeli po sniženoj ceni, dok traju zalihe.", shopify: "snizeno" },
  { slug: "izdvajamo", name: "Izdvajamo", title: "Izdvajamo", description: "Modeli koje trenutno najviše preporučujemo.", shopify: "izdvajamo" },
  { slug: "sve", name: "Sve", title: "Sva muška odeća", description: "Cela Verdi kolekcija na jednom mestu.", shopify: "all" },
];

export const MENU = [
  ...CATEGORIES.map((c) => ({ href: `/kategorija/${c.slug}`, label: c.name, isSale: false })),
  { href: "/kategorija/snizeno", label: "Sniženo", isSale: true },
];

export const HELP_LINKS = [
  { href: "/dostava-i-placanje", label: "Dostava i plaćanje" },
  { href: "/zamena-i-povrat", label: "Zamena i povrat" },
  { href: "/vodic-za-velicine", label: "Vodič za veličine" },
  { href: "/cesta-pitanja", label: "Česta pitanja" },
  { href: "/kontakt", label: "Kontakt" },
];

const fs = SITE.freeShippingFrom.toLocaleString("sr-RS").replace(/,/g, ".");

export const FAQ_GENERAL = [
  {
    q: "Šta ako mi ne odgovara veličina?",
    a: `Imaš ${SITE.returnDays} dana od prijema da zameniš veličinu ili vratiš proizvod, ako je neoštećen i sa originalnom etiketom. Javi nam se i dogovaramo zamenu.`,
  },
  {
    q: "Kako se plaća?",
    a: "Isključivo pouzećem: plaćaš kuriru kad ti donese paket. Ništa ne plaćaš unapred.",
  },
  {
    q: "Koliko čekam isporuku?",
    a: `Dostava na teritoriji Srbije traje ${SITE.deliveryDays}, kurirskom službom sa praćenjem pošiljke. Dostava je ${SITE.shippingPrice} RSD, a besplatna preko ${fs} RSD.`,
  },
  {
    q: "Kako da izaberem pravu veličinu?",
    a: "Na stranici proizvoda klikni „Koji je moj broj?“ i pogledaj tabelu. Ako nisi siguran, javi nam se pre porudžbine i pomoći ćemo ti da izabereš.",
  },
  {
    q: "Šaljete li van Srbije?",
    a: "Trenutno šaljemo samo na adrese u Srbiji.",
  },
];

/** Srpski nazivi boja -> boja kruga na sajtu. */
export const COLOR_HEX: Record<string, string> = {
  crna: "#111111",
  bela: "#f4f4f1",
  siva: "#8d8f8e",
  "svetlo siva": "#c9cac8",
  "tamno siva": "#4a4c4b",
  antracit: "#3a3d3e",
  teget: "#1d2a44",
  plava: "#2f5d9a",
  "svetlo plava": "#8fb3d9",
  "tamno plava": "#1f3557",
  maslinasta: "#6b6b3a",
  zelena: "#2f6b45",
  "tamno zelena": "#1f4b36",
  bez: "#d8c3a0",
  "bež": "#d8c3a0",
  krem: "#efe6d2",
  oker: "#c18a2c",
  braon: "#6b4a31",
  "tamno braon": "#4a3222",
  kafa: "#6f4e37",
  crvena: "#a8262c",
  bordo: "#6d1f2a",
  "bordo crvena": "#6d1f2a",
  narandzasta: "#d9792b",
  zuta: "#e2c044",
  ljubicasta: "#5d3f7a",
  roze: "#e3a7b6",
  kamel: "#b9875a",
  mint: "#a7d8c2",
};

export function colorHex(name: string | null | undefined) {
  if (!name) return null;
  const k = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "dj")
    .trim();
  return COLOR_HEX[k] ?? COLOR_HEX[name.toLowerCase().trim()] ?? null;
}
