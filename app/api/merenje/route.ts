import { TRACKING_URL, trackingOn } from "@/lib/tracking";

const SECRET = process.env.PRACENJE_TAJNI_KLJUC || "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Prosleđuje događaj alatu za merenje i postavlja kolačić _ktv sa našeg domena.
 * Skripta zove ovu adresu tek posle pristanka ili kada se pristanak povuče. Ostali kolačići sajta se ne prosleđuju.
 */
export async function POST(req: Request) {
  if (!trackingOn || !SECRET) return new Response(null, { status: 404 });
  const raw = await req.text();
  if (raw.length > 32_000) return new Response(null, { status: 413 });
  let body: { consent?: unknown; visitor_id?: unknown } | null;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  const r = await fetch(`${TRACKING_URL}/api/collect`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "text/plain",
      Authorization: `Bearer ${SECRET}`,
      Origin: req.headers.get("origin") || "",
      "User-Agent": req.headers.get("user-agent") || "",
      "X-Visitor-IP": req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "",
    },
    body: raw,
  }).catch((e) => console.error("pracenje", e));
  if (!r) return new Response(null, { status: 502 });

  const headers = new Headers({ "Cache-Control": "no-store" });
  const id = body?.visitor_id;
  if (r.ok && typeof id === "string" && UUID.test(id) && typeof body?.consent === "boolean") {
    headers.set("Set-Cookie", `_ktv=${body.consent ? id : ""}; Path=/; Max-Age=${body.consent ? 90 * 86400 : 0}; SameSite=Lax; Secure`);
  }
  return new Response(null, { status: r.ok ? 204 : r.status, headers });
}
