// Merenje oglasa preko našeg alata. Bez obe promenljive sajt radi kao i pre: nema trake, skripte ni ovih slanja.
export const TRACKING_URL = process.env.NEXT_PUBLIC_PRACENJE_URL || "";
export const TRACKING_KEY = process.env.NEXT_PUBLIC_PRACENJE_KEY || "";
export const trackingOn = Boolean(TRACKING_URL && TRACKING_KEY);

/** Isti ID nosi kupovina iz pregledača i sa servera, pa je Meta broji jednom. Alat ga pravi po istom pravilu. */
export const purchaseEventId = (orderNumber: string) => `order_${orderNumber}`;

type Call = ["consent", boolean] | ["track", string, Record<string, unknown> | undefined, string];
type Konv = { push: (call: Call) => void; visitorId?: () => string | null };
declare global { interface Window { konv?: Konv } }

// Dok se skripta ne učita, pozivi čekaju u nizu koji ona posle preuzme.
export function konv(call: Call) {
  if (!trackingOn) return;
  window.konv ??= [] as unknown as Konv;
  window.konv.push(call);
}

/** Oznaka posetioca za porudžbinu; null bez saglasnosti. */
export const visitorId = () => (trackingOn && window.konv?.visitorId?.()) || null;
