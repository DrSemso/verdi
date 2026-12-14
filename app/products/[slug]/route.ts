import { NextResponse, type NextRequest } from "next/server";
import { getCatalog, legacyTarget } from "@/lib/catalog";

// Stari Shopify linkovi (reklame, Google): /products/<handle> -> nova stranica, sa istim parametrima (fbclid, utm).
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const to = legacyTarget(await getCatalog(), decodeURIComponent(slug)) ?? "/kategorija/sve";
  const url = new URL(to, req.url);
  url.search = req.nextUrl.search;
  return NextResponse.redirect(url, 301);
}
