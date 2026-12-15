import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServer, hasSupabase } from "./supabase";

export const ORDER_STATUSES = [
  { key: "nova", label: "Nova", tone: "pink" },
  { key: "potvrdjena", label: "Potvrđena", tone: "blue" },
  { key: "poslata", label: "Poslata", tone: "amber" },
  { key: "isporucena", label: "Isporučena", tone: "green" },
  { key: "vracena", label: "Vraćena", tone: "gray" },
  { key: "otkazana", label: "Otkazana", tone: "gray" },
] as const;

export function statusLabel(key: string) {
  return ORDER_STATUSES.find((s) => s.key === key) ?? { key, label: key, tone: "gray" as const };
}

/** Ulogovani admin ili preusmerenje na prijavu. */
export async function requireAdmin() {
  if (!hasSupabase) redirect("/admin/prijava");
  const sb = await createSupabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/admin/prijava");
  const { data: ok } = await sb.rpc("is_admin");
  if (!ok) redirect("/admin/prijava?nema-pristupa");
  return { sb, email: data.user.email ?? "" };
}

export type OrderRow = {
  id: number;
  number: string;
  created_at: string;
  status: string;
  customer: { name: string; phone: string; email?: string; address: string; city: string; zip: string; note?: string };
  items: { slug: string; name: string; size?: string; price: number; qty: number; total: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  admin_note: string;
};

export type VariantRow = { id?: number; size: string; stock: number; position: number };

export type ProductRow = {
  id: number;
  slug: string;
  name: string;
  category: string;
  color: string | null;
  group_key: string | null;
  price: number;
  regular_price: number | null;
  images: string[];
  video?: string | null;
  description: string;
  size_matrix: string | null;
  badge: "bestseller" | "novo" | null;
  active: boolean;
  featured: boolean;
  rank: number;
  updated_at: string;
  variants: VariantRow[];
};

export const stockOf = (v: { stock: number }[]) => v.reduce((s, x) => s + x.stock, 0);

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("sr-Latn-RS", { timeZone: "Europe/Belgrade", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Prva slika (srednja veličina) za svaki slug iz porudžbina. */
export async function orderThumbs(
  sb: Awaited<ReturnType<typeof requireAdmin>>["sb"],
  orders: Pick<OrderRow, "items">[],
): Promise<Record<string, string>> {
  const slugs = [...new Set(orders.flatMap((o) => (o.items || []).map((i) => i.slug)))];
  if (!slugs.length) return {};
  const { data } = await sb.from("products").select("slug,images").in("slug", slugs);
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as { slug: string; images: string[] | null }[]) {
    const u = r.images?.[0];
    if (u) out[r.slug] = /\/hq\/[^/]+\.webp$/.test(u) ? u.replace(/\.webp$/, "-m.webp") : u;
  }
  return out;
}
