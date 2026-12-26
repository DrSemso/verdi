import { NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { createSupabasePublic, hasSupabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import { rsd } from "@/lib/format";
import { sendCapiPurchase } from "@/lib/capi";
import { trackingOn } from "@/lib/tracking";
import { reportOrder } from "@/lib/tracking-server";
import { notifyAdmins } from "@/lib/push";
import { adminEmails, dbRpc, esc, hasDb, hasMail, sendMail } from "@/lib/server";

type Body = {
  customer?: Record<string, string>;
  items?: { slug: string; size?: string; qty: number }[];
  fb?: { fbp?: string; fbc?: string; url?: string };
  visitor_id?: string | null;
};

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Neispravan zahtev." }, { status: 400 });
  }

  const c = body.customer || {};
  const customer = {
    name: clip(c.name, 120),
    phone: clip(c.phone, 40),
    email: clip(c.email, 160),
    address: clip(c.address, 200),
    city: clip(c.city, 80),
    zip: clip(c.zip, 10),
    note: clip(c.note, 1000),
  };
  if (customer.name.split(/\s+/).length < 2 || customer.phone.replace(/\D/g, "").length < 8 || customer.address.length < 4 || customer.city.length < 2 || !/^\d{5}$/.test(customer.zip)) {
    return NextResponse.json({ error: "Proveri podatke za dostavu." }, { status: 400 });
  }

  // Cene i zalihe se uvek proveravaju na serveru, sveže iz baze; ne verujemo korpi iz browsera.
  const wanted = (body.items || []).slice(0, 50).map((i) => ({ slug: String(i.slug), size: String(i.size ?? ""), qty: Math.max(1, Math.min(20, Math.floor(Number(i.qty) || 1))) }));
  if (!wanted.length) return NextResponse.json({ error: "Korpa je prazna." }, { status: 400 });
  if (!hasSupabase) return NextResponse.json({ error: "Prodavnica se upravo podešava. Pokušaj malo kasnije." }, { status: 503 });
  const { data } = await createSupabasePublic()
    .from("products")
    .select("slug,name,price,variants(size,stock)")
    .in("slug", [...new Set(wanted.map((i) => i.slug))])
    .eq("active", true);
  const live = (data ?? []) as { slug: string; name: string; price: number; variants: { size: string; stock: number }[] }[];
  const items: { slug: string; name: string; size: string; price: number; qty: number; total: number }[] = [];
  const problems: string[] = [];
  for (const w of wanted) {
    const p = live.find((x) => x.slug === w.slug);
    const v = p?.variants.find((x) => x.size === w.size);
    if (!p || !v) {
      problems.push(`${p?.name ?? "proizvod"} (${w.size || "bez veličine"}) više nije u ponudi`);
      continue;
    }
    if (v.stock < w.qty) {
      problems.push(v.stock ? `${p.name}, ${w.size} (na stanju: ${v.stock})` : `${p.name}, ${w.size} je rasprodat`);
      continue;
    }
    items.push({ slug: p.slug, name: p.name, size: v.size, price: p.price, qty: w.qty, total: p.price * w.qty });
  }
  if (problems.length) return NextResponse.json({ error: `Nema dovoljno na stanju: ${problems.join("; ")}. Izmeni korpu pa poruči ponovo.` }, { status: 409 });

  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const shipping = subtotal >= SITE.freeShippingFrom ? 0 : SITE.shippingPrice;
  const total = subtotal + shipping;

  const d = new Date();
  const number = `VR-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  if (!hasDb && !hasMail) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[order:dev]", number, customer, items, total);
      return NextResponse.json({ number, dev: true });
    }
    return NextResponse.json({ error: "Online porudžbine se upravo podešavaju. Pokušaj malo kasnije." }, { status: 503 });
  }

  let saved = false;
  if (hasDb) {
    try {
      await dbRpc("place_order", { o: { number, customer, items, subtotal, shipping, total } });
      saved = true;
      revalidateTag(CATALOG_TAG); // zalihe su se promenile
    } catch (e) {
      const m = String(e).match(/out_of_stock:([^:"]+):(\d+)/);
      if (m) return NextResponse.json({ error: `Nema dovoljno na stanju: ${m[1]} (na stanju: ${m[2]}). Smanji količinu pa poruči ponovo.` }, { status: 409 });
      console.error("order db", e);
    }
  }

  const rows = items.map((i) => `<tr><td>${esc(i.name)} · ${esc(i.size)}</td><td align="center">${i.qty}</td><td align="right">${rsd(i.total)}</td></tr>`).join("");
  const table = `<table cellpadding="6" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:14px">${rows}
    <tr><td colspan="2">Dostava</td><td align="right">${shipping ? rsd(shipping) : "Besplatna"}</td></tr>
    <tr><td colspan="2"><b>Ukupno (pouzećem)</b></td><td align="right"><b>${rsd(total)}</b></td></tr></table>`;
  const who = `<p style="font-family:Arial,sans-serif;font-size:14px">${esc(customer.name)}<br>${esc(customer.address)}<br>${esc(customer.zip)} ${esc(customer.city)}<br>Tel: ${esc(customer.phone)}${
    customer.email ? `<br>Email: ${esc(customer.email)}` : ""
  }${customer.note ? `<br><br>Napomena: ${esc(customer.note)}` : ""}</p>`;

  const mailed = await sendMail(adminEmails(), `Nova porudžbina ${number} — ${rsd(total)}`, `<h2 style="font-family:Arial,sans-serif">Nova porudžbina ${number}</h2>${who}${table}`, customer.email || undefined);

  if (!saved && !mailed) {
    return NextResponse.json({ error: "Porudžbina nije poslata. Pokušaj ponovo za par minuta." }, { status: 502 });
  }

  if (customer.email) {
    await sendMail(
      [customer.email],
      `Hvala na porudžbini ${number} · Verdi`,
      `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1a1a1a"><h2 style="font-weight:normal">Hvala na porudžbini!</h2>
       <p>Primili smo tvoju porudžbinu <b>${number}</b>. Paket stiže za ${SITE.deliveryDays}, a plaćaš kuriru pouzećem.</p>${table}
       <p>Adresa za dostavu:</p>${who}<p>Pitanja? Samo odgovori na ovaj mejl.</p></div>`,
      adminEmails()[0]
    );
  }

  // Kupovinu Meti javlja ili alat za merenje ili sajt direktno, nikad oba.
  if (trackingOn) after(() => reportOrder({ number, total, customer, items, visitorId: clip(body.visitor_id, 40) }));
  else await sendCapiPurchase({ req, number, customer, items, total, fb: body.fb });

  const pcs = items.reduce((s, i) => s + i.qty, 0);
  await notifyAdmins({
    title: `Nova porudžbina · ${rsd(total)}`,
    body: `${customer.name}, ${customer.city} · ${pcs} kom · ${items.map((i) => `${i.name} ${i.size}`).join(", ").slice(0, 120)}`,
    url: "/admin/porudzbine",
  });

  return NextResponse.json({ number, total });
}
