import Link from "next/link";
import type { Metadata } from "next";
import { ARTICLES } from "@/lib/articles";

export const metadata: Metadata = { title: "Saveti za muškarce", description: "Stil, boje i kombinacije: kratki vodiči za mušku garderobu.", alternates: { canonical: "/saveti" } };

export default function Blog() {
  return (
    <div className="wrap info-page">
      <h1 className="sec-title" style={{ fontSize: 36 }}>
        Saveti za muškarce
      </h1>
      <div className="blog-list">
        {ARTICLES.map((a) => (
          <Link key={a.slug} href={`/saveti/${a.slug}`} className="blog-card">
            <img src={a.image} alt="" loading="lazy" />
            <h2>{a.title}</h2>
            <p>{a.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
