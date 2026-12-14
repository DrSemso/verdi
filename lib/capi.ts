import { createHash } from "node:crypto";

// Meta Conversions API: server-side Purchase, isti event_id (broj porudžbine) kao u browseru.
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const TOKEN = process.env.META_CAPI_TOKEN;

const h = (v?: string) => (v ? createHash("sha256").update(v.trim().toLowerCase()).digest("hex") : undefined);
const digits = (v: string) => v.replace(/\D/g, "").replace(/^0/, "381");
const plain = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "dj").replace(/[^a-z]/gi, "");

export async function sendCapiPurchase(o: {
  req: Request;
  number: string;
  customer: { name: string; phone: string; email: string; city: string; zip: string };
  items: { slug: string; price: number; qty: number }[];
  total: number;
  fb?: { fbp?: string; fbc?: string; url?: string };
}) {
  if (!PIXEL || !TOKEN) return;
  const [fn, ...rest] = o.customer.name.split(/\s+/);
  const ip = (o.req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || undefined;
  const user_data = Object.fromEntries(
    Object.entries({
      em: o.customer.email ? [h(o.customer.email)] : undefined,
      ph: [h(digits(o.customer.phone))],
      fn: [h(plain(fn))],
      ln: rest.length ? [h(plain(rest.join("")))] : undefined,
      ct: [h(plain(o.customer.city))],
      zp: [h(o.customer.zip)],
      country: [h("rs")],
      client_ip_address: ip,
      client_user_agent: o.req.headers.get("user-agent") || undefined,
      fbp: o.fb?.fbp,
      fbc: o.fb?.fbc,
    }).filter(([, v]) => v !== undefined)
  );
  const event = {
    event_name: "Purchase",
    event_time: Math.floor(Date.now() / 1000),
    event_id: o.number,
    action_source: "website",
    event_source_url: o.fb?.url?.slice(0, 500),
    user_data,
    custom_data: {
      currency: "RSD",
      value: o.total,
      content_type: "product",
      content_ids: o.items.map((i) => i.slug),
      contents: o.items.map((i) => ({ id: i.slug, quantity: i.qty, item_price: i.price })),
      num_items: o.items.reduce((a, i) => a + i.qty, 0),
      order_id: o.number,
    },
  };
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${PIXEL}/events?access_token=${encodeURIComponent(TOKEN)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: [event] }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) console.error("capi", r.status, (await r.text()).slice(0, 300));
  } catch (e) {
    console.error("capi", e);
  }
}
