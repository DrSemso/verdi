"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, ORDER_STATUSES } from "@/lib/admin";
import { CATALOG_TAG } from "@/lib/catalog";
import { CATEGORIES } from "@/lib/site";
import { textToHtml } from "@/lib/format";

function refreshShop(slug?: string) {
  revalidateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/proizvod/${slug}`);
}

export async function setOrderStatus(id: number, status: string) {
  const { sb } = await requireAdmin();
  if (!ORDER_STATUSES.some((s) => s.key === status)) throw new Error("Nepoznat status");
  const { error } = await sb.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function saveOrderNote(id: number, note: string) {
  const { sb } = await requireAdmin();
  const { error } = await sb.from("orders").update({ admin_note: note.slice(0, 2000) }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/porudzbine/${id}`);
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "dj")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export type ProductInput = {
  id?: number;
  name: string;
  slug?: string;
  category: string;
  color: string;
  groupKey: string;
  price: number;
  regularPrice: number | null;
  description: string;
  images: string[];
  video: string | null;
  sizeMatrix: string;
  badge: "" | "bestseller" | "novo";
  active: boolean;
  featured: boolean;
  variants: { size: string; stock: number }[];
  /** primeni cenu i staru cenu na sve boje istog modela */
  samePrice?: boolean;
  /** primeni opis na sve boje istog modela */
  sameDescription?: boolean;
};

export async function saveProduct(input: ProductInput): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const { sb } = await requireAdmin();
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Upiši naziv proizvoda." };
  if (!CATEGORIES.some((c) => c.slug === input.category)) return { ok: false, error: "Izaberi kategoriju." };
  const price = Math.round(Number(input.price));
  if (!Number.isFinite(price) || price <= 0) return { ok: false, error: "Cena mora biti veća od 0." };
  const regular = input.regularPrice ? Math.round(Number(input.regularPrice)) : null;
  if (regular !== null && regular <= price) return { ok: false, error: "Stara cena mora biti veća od nove (ili ostavi prazno)." };
  if (!input.images.length) return { ok: false, error: "Dodaj bar jednu sliku." };
  const variants = input.variants
    .map((v, i) => ({ size: v.size.trim().slice(0, 20), stock: Math.max(0, Math.floor(Number(v.stock) || 0)), position: i }))
    .filter((v) => v.size);
  if (!variants.length) return { ok: false, error: "Dodaj bar jednu veličinu." };
  if (new Set(variants.map((v) => v.size.toLowerCase())).size !== variants.length) return { ok: false, error: "Ista veličina je upisana dva puta." };

  const row = {
    name,
    category: input.category,
    color: input.color.trim() || null,
    group_key: input.groupKey.trim() ? slugify(input.groupKey) : null,
    price,
    regular_price: regular,
    description: textToHtml(input.description),
    images: input.images,
    video: input.video || null,
    size_matrix: input.sizeMatrix.trim() || null,
    badge: input.badge || null,
    active: input.active,
    featured: input.featured,
    updated_at: new Date().toISOString(),
  };

  let id = input.id;
  let slug: string;
  if (id) {
    const { data, error } = await sb.from("products").update(row).eq("id", id).select("slug").single();
    if (error) return { ok: false, error: error.message };
    slug = data.slug;
  } else {
    // Novi proizvod: jedinstven slug, ide na vrh liste
    slug = slugify(input.slug || [name, input.color].filter(Boolean).join(" ")) || `proizvod-${Date.now()}`;
    const { data: clash } = await sb.from("products").select("slug").like("slug", `${slug}%`);
    if (clash?.some((c) => c.slug === slug)) slug = `${slug}-${(clash?.length ?? 0) + 1}`;
    const { data: top } = await sb.from("products").select("rank").order("rank").limit(1);
    const rank = (top?.[0]?.rank ?? 0) - 1;
    const { data, error } = await sb.from("products").insert({ ...row, slug, rank }).select("id").single();
    if (error) return { ok: false, error: error.message };
    id = data.id as number;
  }

  // Veličine: ažuriraj postojeće, dodaj nove, obriši uklonjene
  const { data: existing } = await sb.from("variants").select("id,size").eq("product_id", id);
  const keep = new Set(variants.map((v) => v.size));
  const gone = (existing ?? []).filter((e) => !keep.has(e.size)).map((e) => e.id);
  if (gone.length) await sb.from("variants").delete().in("id", gone);
  const { error: vErr } = await sb.from("variants").upsert(
    variants.map((v) => ({ product_id: id, ...v })),
    { onConflict: "product_id,size" },
  );
  if (vErr) return { ok: false, error: `Proizvod je sačuvan, ali veličine nisu: ${vErr.message}` };

  // Ista cena / opis za ostale boje istog modela
  if (row.group_key && (input.samePrice || input.sameDescription)) {
    const patch: Record<string, unknown> = { updated_at: row.updated_at };
    if (input.samePrice) Object.assign(patch, { price: row.price, regular_price: row.regular_price });
    if (input.sameDescription) patch.description = row.description;
    const { error: gErr } = await sb.from("products").update(patch).eq("group_key", row.group_key).neq("id", id!);
    if (gErr) return { ok: false, error: `Proizvod je sačuvan, ali ostale boje nisu: ${gErr.message}` };
  }

  refreshShop(slug);
  return { ok: true, id: id! };
}

export async function quickUpdate(id: number, patch: { active?: boolean; featured?: boolean; price?: number }) {
  const { sb } = await requireAdmin();
  const { data, error } = await sb
    .from("products")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("slug")
    .single();
  if (error) throw new Error(error.message);
  refreshShop(data.slug);
  revalidatePath("/admin/proizvodi");
}

/** Brza izmena zalihe jedne veličine (sa liste proizvoda). */
export async function setVariantStock(productId: number, size: string, stock: number) {
  const { sb } = await requireAdmin();
  const n = Math.max(0, Math.floor(Number(stock) || 0));
  const { data, error } = await sb.from("variants").update({ stock: n }).eq("product_id", productId).eq("size", size).select("product_id").single();
  if (error) throw new Error(error.message);
  const { data: p } = await sb.from("products").select("slug").eq("id", data.product_id).single();
  refreshShop(p?.slug);
}

/** Novi redosled proizvoda (ids od prvog ka poslednjem). */
export async function reorderProducts(ids: number[]) {
  const { sb } = await requireAdmin();
  const clean = ids.map(Number).filter((n) => Number.isFinite(n)).slice(0, 2000);
  const { error } = await sb.rpc("reorder_products", { ids: clean });
  if (error) throw new Error(error.message);
  refreshShop();
  revalidatePath("/admin/raspored");
}

export async function deleteProduct(id: number) {
  const { sb } = await requireAdmin();
  const { data } = await sb.from("products").select("slug").eq("id", id).single();
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  refreshShop(data?.slug);
  redirect("/admin/proizvodi");
}
