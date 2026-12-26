import { trackingOn } from "./tracking";
import { FAQ_GENERAL, SITE, phoneHref } from "./site";

const fs = SITE.freeShippingFrom.toLocaleString("sr-RS").replace(/,/g, ".");
const sp = SITE.shippingPrice.toLocaleString("sr-RS");

export type InfoPage = { slug: string; title: string; description: string; html: string };

const contactParts = [
  SITE.phone && `Telefon: <a href="${phoneHref()}">${SITE.phone}</a>`,
  SITE.email && `Email: <a href="mailto:${SITE.email}">${SITE.email}</a>`,
  SITE.instagram && `Instagram: <a href="${SITE.instagram}" target="_blank" rel="noopener">${SITE.instagramHandle || "Instagram"}</a>`,
].filter(Boolean);
const contactLine = contactParts.length ? `<p>${contactParts.join(" · ")}</p>` : `<p>Piši nam preko stranice <a href="/kontakt">Kontakt</a>.</p>`;

const TRACKING_POLICY = `<p>Ako prihvatiš merenje oglasa, beležimo posećene stranice, proizvode, korpu, porudžbinu, IP adresu, vrstu pregledača i sajt ili oglas sa kog dolaziš. Za to koristimo kolačiće <b>_ktv</b>, <b>_fbp</b> i <b>_fbc</b>, koji traju do 90 dana od poslednje posete.</p>
<p>Te podatke šaljemo kompaniji Meta da bismo znali koji oglasi dovode kupce. Uz porudžbinu šaljemo i email, telefon, ime, prezime, grad, poštanski broj i državu u heširanom obliku. Meta podatke može obrađivati i van Srbije.</p>
<p>Podatke za povezivanje sa oglasima brišemo iz našeg alata posle 30 dana. Pristanak možeš povući u svakom trenutku preko „Podešavanja kolačića“ u dnu stranice. Tada prestajemo da šaljemo podatke, brišemo ove kolačiće i podatke za povezivanje iz našeg alata.</p>`;

export const PAGES: InfoPage[] = [
  {
    slug: "dostava-i-placanje",
    title: "Dostava i plaćanje",
    description: `Dostava u celoj Srbiji za ${SITE.deliveryDays}, plaćanje pouzećem.`,
    html: `
<h2>Plaćanje pouzećem</h2>
<p>Plaćaš gotovinom kuriru kad preuzmeš paket. Ništa ne plaćaš unapred.</p>
<h2>Rok isporuke</h2>
<p>Dostava na teritoriji Srbije traje ${SITE.deliveryDays}. Šaljemo kurirskom službom, sa mogućnošću praćenja pošiljke. Isporuka može kasniti zbog praznika ili vanrednih okolnosti; u tom slučaju te obaveštavamo.</p>
<h2>Cena dostave</h2>
<ul>
<li>Dostava: <strong>${sp} RSD</strong></li>
<li><strong>Besplatna dostava</strong> za porudžbine preko ${fs} RSD</li>
</ul>
<p>Cene na sajtu su u dinarima sa uračunatim PDV-om. Trenutno šaljemo samo na adrese u Srbiji.</p>
<h2>Pitanja</h2>
${contactLine}`,
  },
  {
    slug: "zamena-i-povrat",
    title: "Zamena i povrat",
    description: `Imaš ${SITE.returnDays} dana da zameniš veličinu ili vratiš proizvod.`,
    html: `
<p>Imaš <strong>${SITE.returnDays} dana od prijema paketa</strong> da zameniš veličinu ili vratiš proizvod, bez navođenja razloga.</p>
<h2>Kako da zameniš ili vratiš proizvod</h2>
<ul>
<li>Javi nam se i navedi ime i prezime, broj porudžbine, proizvod i veličinu koju želiš.</li>
<li>Vrati proizvod nenošen, neoštećen i sa originalnom etiketom.</li>
<li>Po prijemu i proveri šaljemo novu veličinu ili vraćamo novac najkasnije u roku od 14 dana.</li>
</ul>
<h2>Troškovi slanja</h2>
<p>Troškove povratne pošiljke snosi kupac, osim kada je greška sa naše strane (pogrešan ili oštećen proizvod).</p>
<h2>Reklamacije</h2>
<p>Ako je stigao pogrešan ili oštećen proizvod, javi nam se odmah po prijemu, sa fotografijama. Reklamacije rešavamo u skladu sa Zakonom o zaštiti potrošača Republike Srbije.</p>
${contactLine}`,
  },
  {
    slug: "vodic-za-velicine",
    title: "Vodič za veličine",
    description: "Kako da izmeriš sebe i pogodiš veličinu iz prve.",
    html: `
<p>Najčešći razlog pogrešne veličine nije loš izbor modela nego procena bez merenja. Treba ti manje od pet minuta i krojački metar.</p>
<h2>Zašto je merenje bitnije od „obično nosim M“</h2>
<p>Svaki proizvođač kroji malo drugačije. „M“ kod jednog i kod drugog brenda može da se razlikuje i po nekoliko centimetara. Kad poručuješ po stvarnim merama, dobijaš komad koji ti zaista stoji.</p>
<h2>Šta ti treba</h2>
<ul>
<li>Krojački (mekani) metar</li>
<li>Olovka i papir, ili beleška u telefonu</li>
<li>Tanka majica ili merenje bez gornjeg dela odeće</li>
</ul>
<h2>Opšta pravila</h2>
<ul>
<li>Stani uspravno i opušteno, diši normalno.</li>
<li>Ne uvlači stomak i ne isturaj grudi.</li>
<li>Metar drži zategnuto, ali ne stegnuto.</li>
<li>Zapiši svaku meru odmah.</li>
</ul>
<h2>Obim grudi</h2>
<p>Metar horizontalno preko najšireg dela grudnog koša, ispod pazuha, ruke opuštene. Ključna mera za majice, košulje, džempere i jakne.</p>
<h2>Obim struka</h2>
<p>Najtanja tačka trupa, obično 2 do 3 cm iznad pupka. Ne meri preko pojasa farmerki ili trenerki.</p>
<h2>Obim bokova</h2>
<p>Najšira tačka preko zadnjice. Bitno za pantalone, farmerke i bermude.</p>
<h2>Dužina rukava</h2>
<p>Od spoljne ivice ramena do zgloba šake, sa rukom blago savijenom.</p>
<h2>Dužina nogavice</h2>
<p>Od prepona do mesta gde želiš da pantalone završe, obično do gležnja.</p>
<h2>Kad si između dve veličine</h2>
<p>Kod regular kroja uzmi manju za uži fit ili veću za više prostora. Kod slim fit modela uvek uzmi veću.</p>
<h2>Tabela na stranici proizvoda</h2>
<p>Na stranici proizvoda klikni „Koji je moj broj?“, izaberi visinu i kilažu i dobijaš predlog veličine za taj model, uz informaciju da li je na stanju.</p>
${contactLine}`,
  },
  {
    slug: "cesta-pitanja",
    title: "Česta pitanja",
    description: "Odgovori o plaćanju, dostavi, veličinama i zameni.",
    html:
      FAQ_GENERAL.map((f) => `<h2>${f.q}</h2><p>${f.a}</p>`).join("") +
      `<h2>Da li je potrebna registracija?</h2><p>Ne. Poručuješ bez naloga, dovoljno je da uneseš podatke za dostavu.</p>
<h2>Kako da vas kontaktiram?</h2>${contactLine}`,
  },
  {
    slug: "kontakt",
    title: "Kontakt",
    description: "Pitanje o modelu, veličini ili porudžbini? Javi nam se.",
    html: "",
  },
  {
    slug: "o-nama",
    title: "O nama",
    description: "Verdi: muška odeća koja spaja sportsku udobnost i eleganciju.",
    html: `
<p>Verdi je muška odeća koja spaja sportsku udobnost i eleganciju svakodnevnog izdanja. Ne verujemo da odeća mora da bira između te dve stvari, zato biramo materijale i krojeve koji dobro sede i dobro traju, bilo da ideš na trening, na posao ili na kafu.</p>
<p>Svaki komad prolazi kroz pažljivu selekciju pre nego što stigne u ponudu. Fokusirani smo na kvalitet koji se oseti, ne samo vidi: udoban fit, izdržljive tkanine i detalji koji prave razliku u nošenju.</p>
<p>Stojimo iza svakog proizvoda koji prodajemo. Ako nešto ne odgovara, tu smo da pomognemo: brza dostava, jednostavna zamena i podrška kad god zatreba.</p>`,
  },
  {
    slug: "uslovi-koriscenja",
    title: "Uslovi korišćenja",
    description: "Uslovi korišćenja internet prodavnice Verdi.",
    html: `
<p>Korišćenjem sajta ${SITE.url.replace("https://", "")} prihvataš ove uslove korišćenja.</p>
<h2>Cene i dostupnost</h2>
<p>Sve cene su u dinarima (RSD) i uključuju PDV. Proizvodi su dostupni do isteka zaliha. U slučaju greške u ceni ili opisu kontaktiraćemo te pre slanja.</p>
<h2>Poručivanje</h2>
<p>Porudžbina se šalje popunjavanjem forme na sajtu. Zadržavamo pravo da odbijemo porudžbinu u slučaju tehničke greške ili sumnje na zloupotrebu.</p>
<h2>Plaćanje i isporuka</h2>
<p>Plaćanje se vrši isključivo pouzećem, kuriru pri preuzimanju. Uslovi dostave su na stranici <a href="/dostava-i-placanje">Dostava i plaćanje</a>.</p>
<h2>Odustanak od ugovora</h2>
<p>Imaš pravo da odustaneš od kupovine u roku od ${SITE.returnDays} dana od prijema, bez navođenja razloga. Detalji su na stranici <a href="/zamena-i-povrat">Zamena i povrat</a>.</p>
<h2>Intelektualna svojina</h2>
<p>Sadržaj sajta (tekstovi, fotografije i dizajn) zaštićen je i ne sme se koristiti bez pisane saglasnosti.</p>
<h2>Završne odredbe</h2>
<p>Na ove uslove primenjuju se zakoni Republike Srbije.</p>`,
  },
  {
    slug: "politika-privatnosti",
    title: "Politika privatnosti",
    description: "Kako prikupljamo i koristimo lične podatke.",
    html: `
<h2>Koje podatke prikupljamo</h2>
<p>Kada poručuješ, prikupljamo ime i prezime, adresu za dostavu, broj telefona, email adresu (ako je uneseš) i podatke o poručenim proizvodima.</p>
<h2>Zašto ih koristimo</h2>
<ul>
<li>za obradu i isporuku porudžbine,</li>
<li>za komunikaciju u vezi sa porudžbinom,</li>
<li>za vođenje zakonski obavezne evidencije.</li>
</ul>
<h2>Sa kim delimo podatke</h2>
<p>Podatke za dostavu prosleđujemo ${trackingOn ? "" : "isključivo "}kurirskoj službi radi isporuke. ${trackingOn ? "Uz tvoj pristanak, podatke za merenje oglasa šaljemo i kompaniji Meta, kako je opisano pod „Kolačići“. Podatke ne prodajemo." : "Ne prodajemo i ne delimo podatke u druge svrhe."}</p>
<h2>Plaćanje</h2>
<p>Plaćanje je isključivo pouzećem, pa na sajtu ne unosiš nikakve platne podatke.</p>
<h2>Newsletter</h2>
<p>Ako se prijaviš na obaveštenja, email adresu koristimo samo za vesti o novim modelima i akcijama. Odjaviti se možeš u svakom trenutku.</p>
<h2>Kolačići</h2>
<p>Sajt koristi lokalno skladište pregledača da zapamti sadržaj korpe${trackingOn ? " i tvoj izbor o kolačićima" : ""}. Ne koristimo kolačiće za praćenje bez tvoje saglasnosti.</p>
${trackingOn ? TRACKING_POLICY : ""}
<h2>Tvoja prava</h2>
<p>Možeš zatražiti uvid, ispravku ili brisanje svojih podataka, osim onih koje moramo čuvati po zakonu.</p>
${contactLine}`,
  },
];

export function getPage(slug: string) {
  return PAGES.find((p) => p.slug === slug);
}
