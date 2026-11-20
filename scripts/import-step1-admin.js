// Korak 1 (pokreće se u Shopify adminu, admin.shopify.com/store/verdijeans):
// skuplja proizvode, zalihu, tabele veličina (metafield) i kolekcije,
// pa ih ostavlja u window.name da ih korak 2 pročita na verdi.rs (ista kartica).
(async () => {
  const base = location.pathname.match(/\/store\/[^/]+/)[0];
  let all = [];
  let url = `${base}/products.json?limit=250`;
  while (url) {
    const r = await fetch(url);
    const j = await r.json();
    all.push(...j.products);
    const m = (r.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/);
    url = m ? m[1].replace(/^https:\/\/[^/]+/, "") : null;
  }
  const out = [];
  for (const p of all) {
    let matrix = null;
    try {
      const mf = await fetch(`${base}/products/${p.id}/metafields.json`).then((r) => r.json());
      matrix = (mf.metafields || []).find((m) => m.namespace === "custom" && /tabela|matrix|matric/.test(m.key))?.value ?? null;
    } catch {}
    out.push({
      id: p.id, h: p.handle, t: p.title, type: p.product_type, tags: p.tags, body: p.body_html, created: p.created_at, status: p.status,
      opts: p.options.map((o) => o.name),
      img: p.images.map((i) => ({ id: i.id, src: i.src, vids: i.variant_ids })),
      v: p.variants.map((v) => ({ id: v.id, sku: v.sku, o1: v.option1, o2: v.option2, price: v.price, cmp: v.compare_at_price, qty: v.inventory_quantity, img: v.image_id })),
      matrix,
    });
  }
  window.name = JSON.stringify({ verdiImport: out });
  return `${out.length} proizvoda, ${out.filter((x) => x.matrix).length} sa tabelom veličina`;
})();
