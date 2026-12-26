"use client";

import { konv, trackingOn } from "./tracking";

// Meta Pixel (browser). Purchase ide i preko Conversions API sa istim event_id (deduplikacija).
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

type Fbq = (...args: unknown[]) => void;

// Kad je alat za merenje uključen, piksel čeka saglasnost: null = još nema izbora, događaji čekaju u redu.
let consent: boolean | null = null;
let waiting: (() => void)[] = [];

/** Isto što i zvanični isečak iz MetaPixel.tsx, ali tek posle pristanka i bez automatskog PageView. */
function loadPixel() {
  const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq };
  if (w.fbq || !PIXEL_ID) return;
  const n = ((...args: unknown[]) => {
    if (n.callMethod) n.callMethod(...args);
    else n.queue.push(args);
  }) as Fbq & { callMethod?: Fbq; queue: unknown[][]; push: unknown; loaded: boolean; version: string };
  Object.assign(n, { push: n, loaded: true, version: "2.0", queue: [] });
  w.fbq = w._fbq = n;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  n("init", PIXEL_ID);
}

/** Poziva ga traka za kolačiće. Odbijanje i povlačenje gase slanje i brišu kolačiće za merenje. */
export function applyConsent(granted: boolean) {
  consent = granted;
  konv(["consent", granted]);
  if (granted) loadPixel();
  (window as unknown as { fbq?: Fbq }).fbq?.("consent", granted ? "grant" : "revoke");
  const queued = waiting;
  waiting = [];
  if (granted) return queued.forEach((run) => run());
  const host = location.hostname.replace(/^www\./, "");
  for (const name of ["_fbp", "_fbc"]) for (const domain of ["", `; domain=${host}`, `; domain=.${host}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
}

const TOOL_NAMES: Record<string, string> = { PageView: "page_view", ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout" };

/** Isti događaj, sa istim ID-jem, ide pikselu i alatu za merenje. Kupovinu alatu javlja server. */
function trackWithConsent(event: string, params: Record<string, unknown>, id: string) {
  const inBrowser = () => (window as unknown as { fbq?: Fbq }).fbq?.("track", event, params, { eventID: id });
  if (consent) inBrowser();
  else if (consent === null && waiting.length < 20) waiting.push(inBrowser);
  if (!TOOL_NAMES[event]) return;
  const ids = (params.content_ids as string[] | undefined) ?? [];
  const contents = (params.contents as { id: string; quantity: number; item_price: number }[] | undefined) ?? ids.map((x) => ({ id: x, quantity: 1, item_price: Number(params.value) || 0 }));
  const data = ids.length ? { value: params.value, currency: "RSD", items: contents.map((c) => ({ id: c.id, name: params.content_name, quantity: c.quantity, price: c.item_price })) } : undefined;
  konv(["track", TOOL_NAMES[event], data, id]);
}

export const trackPage = () => trackWithConsent("PageView", {}, crypto.randomUUID());

export function track(event: string, params: Record<string, unknown> = {}, eventId?: string) {
  if (typeof window === "undefined") return;
  if (trackingOn) return trackWithConsent(event, { currency: "RSD", content_type: "product", ...params }, eventId ?? crypto.randomUUID());
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (!fbq) return;
  fbq("track", event, { currency: "RSD", content_type: "product", ...params }, eventId ? { eventID: eventId } : undefined);
}

/** _fbp i _fbc kolačići, šalju se serveru za CAPI. */
export function fbCookies() {
  if (typeof document === "undefined") return {};
  const get = (n: string) => document.cookie.split("; ").find((c) => c.startsWith(n + "="))?.slice(n.length + 1);
  return { fbp: get("_fbp"), fbc: get("_fbc") };
}
