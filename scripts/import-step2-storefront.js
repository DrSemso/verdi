// Korak 2 (pokreće se na verdi.rs u istoj kartici posle koraka 1):
// slike -> WebP (1800px + 720px) u Supabase storage, proizvodi -> public.import_catalog().
// SB_URL, SB_KEY (anon) i SECRET (jednokratni ključ za uvoz) se upisuju pre pokretanja.
(async (SB_URL, SB_KEY, SECRET) => {
  const src = JSON.parse(window.name || "{}").verdiImport;
  if (!src) throw new Error("Nema podataka iz koraka 1");

  const CAT = { Pantalone: "pantalone", "Komplet trenerke": "komplet-trenerke", "Džeparke": "dzeparke", Bermude: "bermude", "Muške prolećne jakne": "jakne", "Muški jeans": "farmerice", "Muške majice": "majice", "Džemperi": "dzemperi", "Košulje": "kosulje" };
  const BASE = ["crna", "bela", "siva", "teget", "plava", "maslinasta", "zelena", "bež", "bez", "krem", "oker", "braon", "crvena", "bordo", "antracit", "kamel", "mint", "roze", "žuta", "zuta", "kafa", "narandžasta", "grafit"];
  const PRE = ["tamno", "svetlo"];
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // Boja iz naziva ("... Tamnosiva", "... - Svetlosiva", "Pantalone Crna VR 304") i naziv bez boje
  const colorOf = (title) => {
    const parts = title.split(/\s+/);
    for (let i = 0; i < parts.length; i++) {
      const w = parts[i].toLowerCase().replace(/[^a-zžšćčđ]/g, "");
      const n = (parts[i + 1] || "").toLowerCase();
      let c = null, rm = [i];
      for (const p of PRE) {
        if (w === p && BASE.includes(n)) { c = `${p} ${n}`; rm = [i, i + 1]; }
        else if (w.startsWith(p) && BASE.includes(w.slice(p.length))) c = `${p} ${w.slice(p.length)}`;
      }
      if (!c && BASE.includes(w)) c = w;
      if (c) {
        const base = parts.filter((_, k) => !rm.includes(k)).join(" ").replace(/\s*[-–]\s*$/, "").replace(/\s+[-–]\s+/g, " ");
        return { color: cap(c === "bez" ? "bež" : c), base };
      }
    }
    return { color: null, base: title };
  };

  // Redosled iz kolekcija (ručni raspored u Shopify-u) i posebne kolekcije
  const coll = async (h) => {
    const r = [];
    for (let p = 1; p < 10; p++) {
      const j = await fetch(`/collections/${h}/products.json?limit=250&page=${p}`).then((x) => x.json());
      r.push(...j.products.map((x) => x.handle));
      if (j.products.length < 250) break;
    }
    return r;
  };
  const rankOf = {};
  const shopifyCats = ["muske-komplet-trenerke", "muske-pantalone", "dzeparke", "muski-dzemperi", "muske-majice", "muske-farmerice", "muske-prolecne-jakne", "muske-kosulje", "bermude"];
  for (const h of shopifyCats) (await coll(h)).forEach((x, i) => (rankOf[x] ??= i * 10));
  const featured = new Set(await coll("izdvajamo"));
  const novo = new Set(await coll("novo"));

  // Slike: preuzmi sa verdi.rs/cdn (isti domen), napravi dve WebP verzije, pošalji u storage
  const toWebp = async (blob, max) => {
    const bmp = await createImageBitmap(blob);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob(res, "image/webp", 0.86));
  };
  const put = async (path, blob) => {
    const r = await fetch(`${SB_URL}/storage/v1/object/products/${path}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "image/webp", "cache-control": "31536000" }, body: blob });
    if (!r.ok && !/Duplicate|already exists/i.test(await r.clone().text())) throw new Error(`upload ${path}: ${r.status} ${await r.text()}`);
  };
  const imgMap = {};
  const queue = [];
  src.forEach((p) => p.img.forEach((i) => queue.push(i)));
  const extra = (window.verdiExtraImages || []).map((u, k) => ({ id: `extra-${k}`, src: u }));
  queue.push(...extra);
  let done = 0, failed = [];
  const worker = async () => {
    while (queue.length) {
      const i = queue.shift();
      try {
        const u = i.src.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, "");
        const local = u.startsWith("/cdn/") ? u : `/cdn/shop/${u.replace(/^\/s\/files\/\d+\/\d+\/\d+\/\d+\//, "")}`;
        let blob = await fetch(local).then((r) => (r.ok ? r.blob() : null));
        if (!blob) blob = await fetch(i.src).then((r) => r.blob());
        const path = `shopify/${i.id}`;
        await put(`${path}.webp`, await toWebp(blob, 1800));
        await put(`${path}-m.webp`, await toWebp(blob, 720));
        imgMap[i.id] = `${SB_URL}/storage/v1/object/public/products/${path}.webp`;
      } catch (e) {
        failed.push(String(i.src) + " " + e);
      }
      done++;
      if (done % 25 === 0) console.log("slike", done);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  window.verdiImgMap = imgMap;

  // Proizvodi: svaka boja posebno; Boja + Veličina se deli na više proizvoda
  const rows = [];
  for (const p of src) {
    const ci = p.opts.findIndex((o) => /^boja$/i.test(o));
    const si = p.opts.findIndex((o) => /veli/i.test(o));
    const sizeOf = (v) => (si >= 0 ? (si === 0 ? v.o1 : v.o2) : v.o1 === "Default Title" ? "Univerzalna" : v.o1);
    const groups = ci >= 0 ? [...new Set(p.v.map((v) => (ci === 0 ? v.o1 : v.o2)))].map((c) => ({ color: c, vs: p.v.filter((v) => (ci === 0 ? v.o1 : v.o2) === c) })) : [{ color: null, vs: p.v }];
    const fromTitle = colorOf(p.t);
    const suffix = (p.h.match(/-(\d)$/) || [])[1];
    groups.forEach((g, gi) => {
      const color = g.color ?? fromTitle.color;
      const base = g.color ? p.t : fromTitle.base;
      const vids = new Set(g.vs.map((v) => v.id));
      // Slike bez varijante pripadaju bloku poslednje povezane slike pre njih (Shopify redosled)
      let owner = null;
      const own = p.img.map((i) => (i.vids.length ? (owner = i.vids) : owner));
      let imgs = ci >= 0 ? p.img.filter((i, k) => (own[k] ?? own.find(Boolean) ?? []).some((x) => vids.has(x))) : p.img;
      if (!imgs.length) imgs = p.img;
      const price = Math.round(Number(g.vs[0].price));
      const cmp = g.vs[0].cmp ? Math.round(Number(g.vs[0].cmp)) : null;
      rows.push({
        slug: ci >= 0 ? `${p.h}-${slug(g.color)}` : p.h,
        old_slug: p.h,
        shopify_id: p.id,
        name: g.color ? `${p.t} ${g.color}` : p.t,
        category: CAT[p.type] ?? "pantalone",
        color,
        group_key: color ? slug(base) + (suffix ? `-${suffix}` : "") : null,
        price,
        regular_price: cmp && cmp > price ? cmp : null,
        images: imgs.map((i) => imgMap[i.id]).filter(Boolean),
        description: p.body || "",
        size_matrix: p.matrix,
        badge: novo.has(p.h) ? "novo" : null,
        featured: featured.has(p.h),
        rank: (rankOf[p.h] ?? 900) + gi,
        created_at: p.created,
        variants: g.vs.map((v, k) => ({ size: sizeOf(v), stock: Math.max(0, v.qty || 0), position: k, sku: v.sku || null })),
      });
    });
  }
  // Ako je naziv bez boje (npr. "Milano pantalone Bež"), grupa je handle
  rows.filter((r) => r.slug !== r.old_slug).forEach((r) => (r.group_key = r.old_slug));

  const r = await fetch(`${SB_URL}/rest/v1/rpc/import_catalog`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ secret: SECRET, rows }) });
  const res = await r.text();
  window.verdiImportResult = { rows: rows.length, images: Object.keys(imgMap).length, failed, res };
  return JSON.stringify({ proizvoda: rows.length, slika: Object.keys(imgMap).length, greske: failed.length, baza: r.status + " " + res.slice(0, 200) });
})(/*SB_URL*/, /*SB_KEY*/, /*SECRET*/);
