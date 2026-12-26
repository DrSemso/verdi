import { TRACKING_URL, trackingOn } from "@/lib/tracking";

/** Skripta alata, poslužena sa našeg domena. */
export async function GET() {
  if (!trackingOn) return new Response(null, { status: 404 });
  const r = await fetch(`${TRACKING_URL}/t.js`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r?.ok) return new Response(null, { status: 502 });
  return new Response(await r.text(), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
