import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Osvežava Supabase sesiju samo na admin stranicama.
export async function middleware(request: NextRequest) {
  // Admin radi samo na jednom domenu, da sesija (kolačić) ne bude podeljena na dva sajta.
  if (request.nextUrl.hostname === "verdi-nu.vercel.app") {
    const to = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://verdi.rs");
    return NextResponse.redirect(to, 308);
  }
  // Prefetch linkova ne osvežava sesiju (sprečava paralelna osvežavanja istog tokena).
  if (request.headers.get("next-router-prefetch") || request.headers.get("purpose") === "prefetch") return NextResponse.next();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
