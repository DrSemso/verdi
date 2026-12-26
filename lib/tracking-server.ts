import "server-only";
import { TRACKING_URL } from "./tracking";

const SECRET = process.env.PRACENJE_TAJNI_KLJUC || "";

type Order = {
  number: string;
  total: number;
  visitorId: string;
  customer: { name: string; phone: string; email: string; city: string; zip: string };
  items: { slug: string; name: string; price: number; qty: number }[];
};

/**
 * Javlja potvrđenu porudžbinu alatu za merenje. Bez saglasnosti (visitorId je prazan) podaci kupca se ne šalju,
 * samo broj i iznos. Greška se beleži, a kupovina prolazi.
 */
export async function reportOrder(o: Order) {
  if (!TRACKING_URL || !SECRET) return;
  const [first, ...rest] = o.customer.name.split(/\s+/);
  try {
    const r = await fetch(`${TRACKING_URL}/api/v1/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        order_id: o.number,
        value: o.total,
        currency: "RSD",
        items: o.items.map((i) => ({ id: i.slug, name: i.name, quantity: i.qty, price: i.price })),
        ...(o.visitorId && {
          visitor_id: o.visitorId,
          customer: {
            email: o.customer.email,
            phone: o.customer.phone,
            first_name: first,
            last_name: rest.join(" "),
            city: o.customer.city,
            postal_code: o.customer.zip,
            country: "RS",
          },
        }),
      }),
    });
    if (!r.ok) console.error("pracenje", r.status, await r.text());
  } catch (e) {
    console.error("pracenje", e);
  }
}
