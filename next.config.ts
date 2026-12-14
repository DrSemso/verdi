import type { NextConfig } from "next";
import { CATEGORIES, COLLECTIONS } from "./lib/site";

// Preusmerenja sa starog Shopify sajta na nove adrese
const nextConfig: NextConfig = {
  async redirects() {
    return [
      // /products/:slug obrađuje app/products/[slug]/route.ts (čuva fbclid/utm iz reklama)
      { source: "/collections/:c/products/:slug", destination: "/products/:slug", permanent: true },
      ...[...CATEGORIES, ...COLLECTIONS]
        .filter((c) => c.shopify)
        .map((c) => ({ source: `/collections/${c.shopify}`, destination: `/kategorija/${c.slug}`, permanent: true })),
      { source: "/collections/frontpage", destination: "/", permanent: true },
      { source: "/collections", destination: "/kategorija/sve", permanent: true },
      { source: "/pages/o-nama", destination: "/o-nama", permanent: true },
      { source: "/pages/vodic-za-velicine", destination: "/vodic-za-velicine", permanent: true },
      { source: "/policies/privacy-policy", destination: "/politika-privatnosti", permanent: true },
      { source: "/blogs/saveti-za-muskarce/:slug", destination: "/saveti/:slug", permanent: true },
      { source: "/blogs/:blog", destination: "/saveti", permanent: true },
      { source: "/cart", destination: "/korpa", permanent: true },
      { source: "/search", destination: "/pretraga", permanent: true },
      { source: "/account/:path*", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] }];
  },
  images: { unoptimized: true },
};

export default nextConfig;
