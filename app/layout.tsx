import type { Metadata, Viewport } from "next";
import { Assistant } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";

const sans = Assistant({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Verdi · Muška sportsko-elegantna odeća",
    template: "%s · Verdi",
  },
  description:
    "Muške komplet trenerke, pantalone, džeparke, džemperi i jakne. Plaćanje pouzećem, dostava u celoj Srbiji, zamena veličine 15 dana.",
  openGraph: { siteName: "Verdi", locale: "sr_RS", type: "website" },
  alternates: { canonical: "/" },
  robots: process.env.NEXT_PUBLIC_NOINDEX === "1" ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: "#16211b", width: "device-width", initialScale: 1 };

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  name: "Verdi",
  url: SITE.url,
  ...(SITE.email ? { email: SITE.email } : {}),
  ...(SITE.phone ? { telephone: SITE.phone.replace(/[\s-]/g, "") } : {}),
  ...(SITE.instagram ? { sameAs: [SITE.instagram] } : {}),
  address: { "@type": "PostalAddress", addressCountry: "RS" },
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE.url}/pretraga?q={q}`,
    "query-input": "required name=q",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="sr-Latn-RS" className={sans.variable}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      </body>
    </html>
  );
}
