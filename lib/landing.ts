import { FAQ_GENERAL, SITE } from "./site";
import type { Product } from "./products";

export type Landing = {
  /** group_key modela */
  key: string;
  title: string;
  eyebrow: string;
  promise: string;
  benefits: { t: string; d: string }[];
  faq: { q: string; a: string }[];
};

const POLO_FAQ = [
  { q: "Od čega je džemper?", a: "Kombinacija kašmira i pamuka: mekan je uz telo, topao, a ipak dovoljno lagan za nošenje u zatvorenom ceo dan." },
  { q: "Kakav je kroj?", a: "Slim fit, prati liniju tela. Ako si između dve veličine ili voliš više prostora, uzmi veću." },
];

const BASE_BENEFITS = [
  { t: "Kašmir i pamuk", d: "Mekano uz kožu, ne grebe i drži toplotu bez težine." },
  { t: "Slim fit kroj", d: "Uredno pada uz telo, izgleda dobro i ispod sakoa i samostalno." },
  { t: "Ide uz sve", d: "Uz farmerke, pantalone ili chino: od posla do večernjeg izlaska." },
];

const LANDINGS: Landing[] = [
  {
    key: "polo-dzemper-tekstura",
    title: "Polo džemper sa teksturom",
    eyebrow: "Kašmir i pamuk",
    promise: "Sitna pletena tekstura i klasična polo kragna. Elegantan bez truda, udoban ceo dan.",
    benefits: [{ t: "Tekstura koja se vidi", d: "Sitan pleteni uzorak daje dubinu i izgleda skuplje nego što košta." }, ...BASE_BENEFITS.slice(0, 2)],
    faq: POLO_FAQ,
  },
  {
    key: "polo-dzemper",
    title: "Polo džemper",
    eyebrow: "Kašmir i pamuk",
    promise: "Glatka, fina pletenina i polo kragna sa tri dugmeta. Komad koji nosiš i na posao i na večeru.",
    benefits: BASE_BENEFITS,
    faq: POLO_FAQ,
  },
  {
    key: "polo-dzemper-zip",
    title: "Polo džemper sa zipom",
    eyebrow: "Kašmir i pamuk",
    promise: "Kratak zip i kontrastni porub. Sportski detalj, elegantan utisak.",
    benefits: [{ t: "Kontrastni porub", d: "Tanka linija na kragni, rukavima i struku daje mu prepoznatljiv izgled." }, ...BASE_BENEFITS.slice(0, 2)],
    faq: POLO_FAQ,
  },
];

export function landingFor(key: string, group: Product[]): Landing {
  const hit = LANDINGS.find((l) => l.key === key);
  const shared = [
    { q: "Kako plaćam?", a: "Pouzećem: plaćaš kuriru tek kad preuzmeš paket. Ništa ne plaćaš unapred." },
    { q: "Šta ako ne odgovara veličina?", a: `Imaš ${SITE.returnDays} dana da zameniš veličinu ili vratiš proizvod.` },
    { q: "Koliko čeka dostava?", a: `Dostava traje ${SITE.deliveryDays}. Besplatna je za porudžbine preko ${SITE.freeShippingFrom.toLocaleString("sr-RS").replace(/,/g, ".")} RSD.` },
  ];
  if (hit) return { ...hit, faq: [...hit.faq, ...shared] };
  const first = group[0];
  const title = first.color ? first.name.replace(new RegExp(`\\s*[–-]\\s*${first.color}$`, "i"), "") : first.name;
  return { key, title, eyebrow: "Verdi", promise: first.summary.slice(0, 160), benefits: [], faq: [...shared, ...FAQ_GENERAL.slice(0, 2)] };
}

export function landingKeys() {
  return LANDINGS.map((l) => l.key);
}
