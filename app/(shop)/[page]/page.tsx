import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PAGES, getPage } from "@/lib/pages";
import { SITE, phoneHref } from "@/lib/site";
import ContactForm from "@/components/ContactForm";
import { IconInstagram, IconMail, IconPhone } from "@/components/Icons";

type Props = { params: Promise<{ page: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return PAGES.map((p) => ({ page: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const p = getPage(page);
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/${p.slug}` } };
}

export default async function InfoPage({ params }: Props) {
  const { page } = await params;
  const p = getPage(page);
  if (!p) notFound();
  return (
    <div className="wrap info-page">
      <div className="prose">
        <h1>{p.title}</h1>
        {p.slug === "kontakt" ? (
          <>
            <p className="lead">Pitanje o modelu, veličini ili porudžbini? Piši nam i odgovaramo u najkraćem roku.</p>
            {(SITE.phone || SITE.email || SITE.instagram) && (
              <div className="contact-cards">
                {SITE.phone && (
                  <a className="contact-card" href={phoneHref()}>
                    <IconPhone />
                    <b>Telefon</b>
                    <span>{SITE.phone}</span>
                  </a>
                )}
                {SITE.email && (
                  <a className="contact-card" href={`mailto:${SITE.email}`}>
                    <IconMail />
                    <b>Email</b>
                    <span>{SITE.email}</span>
                  </a>
                )}
                {SITE.instagram && (
                  <a className="contact-card" href={SITE.instagram} target="_blank" rel="noopener">
                    <IconInstagram />
                    <b>Instagram</b>
                    <span>{SITE.instagramHandle}</span>
                  </a>
                )}
              </div>
            )}
            <ContactForm />
          </>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: p.html }} />
        )}
      </div>
    </div>
  );
}
