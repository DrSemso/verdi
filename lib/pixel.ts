"use client";

// Meta Pixel (browser). Purchase ide i preko Conversions API sa istim event_id (deduplikacija).
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

type Fbq = (...args: unknown[]) => void;

export function track(event: string, params: Record<string, unknown> = {}, eventId?: string) {
  if (typeof window === "undefined") return;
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
