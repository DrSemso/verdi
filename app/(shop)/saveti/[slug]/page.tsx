import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ARTICLES, getArticle } from "@/lib/articles";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  if (!a) return {};
  return { title: a.title, description: a.excerpt, alternates: { canonical: `/saveti/${a.slug}` }, openGraph: { images: [a.image], type: "article" } };
}

export default async function ArticlePage({ params }: Props) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: a.title, image: [a.image], datePublished: a.date, author: { "@type": "Organization", name: "Verdi" }, publisher: { "@type": "Organization", name: "Verdi", url: SITE.url } };
  return (
    <div className="wrap info-page">
      <article className="prose">
        <nav className="crumb" aria-label="Putanja">
          <Link href="/">Početna</Link>
          <span className="sep">/</span>
          <Link href="/saveti">Saveti</Link>
        </nav>
        <h1>{a.title}</h1>
        <img className="article-cover" src={a.image} alt="" />
        <div dangerouslySetInnerHTML={{ __html: a.html }} />
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </div>
  );
}
