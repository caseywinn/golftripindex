import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Airtable from "airtable";
import { Article } from "../../../lib/types";
import { formatPublishedDate } from "../../../lib/formatters";
import styles from "../../../styles/article.module.css";
import { renderInlineRich, parseFullText, Block } from "../../../lib/richText";
import React from "react";
import { getPublishedArticles } from "@/lib/airtable";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL, SITE_NAME } from "@/lib/seo";
import EmailSignup from "@/components/EmailSignup";
import ShareButton from "@/components/ShareButton";

export const revalidate = 3600;

function getBase() {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;

  if (!apiKey || !baseId) {
    throw new Error(
      "Missing AIRTABLE_API_KEY or AIRTABLE_BASE_ID env vars for Airtable."
    );
  }

  Airtable.configure({ apiKey });
  return Airtable.base(baseId);
}

const ARTICLES_TABLE = process.env.AIRTABLE_ARTICLES_TABLE || "Articles";

function getAirtableUrlField(f: any, key: string): string | null {
  const v = f?.[key];

  // If it's an Attachment field, Airtable returns an array of objects with `url`.
  if (Array.isArray(v) && v.length > 0 && typeof v[0]?.url === "string") {
    return v[0].url;
  }

  // If it's a plain URL field
  if (typeof v === "string" && v.trim()) {
    const url = v.trim();
    // Same-domain absolute URLs break next/image (not in remotePatterns);
    // normalize to a relative path.
    return url.replace(/^https:\/\/(www\.)?golftripindex\.com/, "");
  }

  return null;
}

async function getPublishedArticleBySlug(slug: string): Promise<Article | null> {
  const base = getBase();

  const records = await base(ARTICLES_TABLE)
    .select({
      maxRecords: 1,
      filterByFormula: `AND({Status}="published",{Slug}="${slug}")`,
    })
    .all();

  const r = records?.[0];
  if (!r) return null;

  const f: any = r.fields;

  // NEW: collect Image N URL fields into a map
  const imageUrls: Record<number, string> = {};
  for (let n = 0; n <= 20; n++) {
    const url = getAirtableUrlField(f, `Image ${n}`);
    if (url) imageUrls[n] = url;
  }

  return {
    id: r.id,
    name: String(f["Name"] ?? ""),
    slug: String(f["Slug"] ?? ""),
    teaser: f["Teaser"] ? String(f["Teaser"]) : null,
    seoTitle: f["SEO Title"] ? String(f["SEO Title"]) : null,
    seoDescription: f["SEO Description"] ? String(f["SEO Description"]) : null,
    fullText: f["Full Text"] ? String(f["Full Text"]) : null,
    author: f["Author"] ? String(f["Author"]) : null,
    publishedOn: f["Published On"] ? String(f["Published On"]) : null,
    status: f["Status"] ? String(f["Status"]) : null,
    category: f["Category"] ? String(f["Category"]) : null,
    imageUrls,
  };
}

export async function generateStaticParams() {
  const articles = await getPublishedArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return {};

  const url = `${SITE_URL}/articles/${slug}`;
  const description = article.seoDescription ?? article.teaser ?? undefined;
  const seoTitle = article.seoTitle ?? article.name;
  const heroImage = article.imageUrls?.[0] ?? `/images/articles/${article.slug}.jpg`;

  return {
    title: seoTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${article.name} | ${SITE_NAME}`,
      description,
      url,
      type: "article",
      images: [{ url: heroImage, width: 1200, height: 630, alt: article.name }],
      ...(article.publishedOn ? { publishedTime: article.publishedOn } : {}),
      ...(article.author ? { authors: [article.author] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.name} | ${SITE_NAME}`,
      description,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const article = await getPublishedArticleBySlug(slug);
  if (!article) return notFound();

  const allArticles = await getPublishedArticles().catch(() => []);
  const related = allArticles
    .filter((a) => a.slug && a.slug !== article.slug && (!article.category || a.category === article.category))
    .slice(0, 6);
  const published = formatPublishedDate(article.publishedOn);
  const blocks = parseFullText(article.fullText ?? "");

  const heroSrc = article.imageUrls?.[0] ?? `/images/articles/${article.slug}.jpg`;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Articles", item: `${SITE_URL}/articles` },
      { "@type": "ListItem", position: 3, name: article.name, item: `${SITE_URL}/articles/${article.slug}` },
    ],
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.name,
    ...(article.teaser ? { description: article.teaser } : {}),
    url: `${SITE_URL}/articles/${article.slug}`,
    image: `${SITE_URL}${heroSrc}`,
    author: article.author
      ? { "@type": "Person", name: article.author }
      : { "@type": "Organization", name: `${SITE_NAME} Editorial Team` },
    ...(article.publishedOn ? { datePublished: article.publishedOn } : {}),
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo-gti.png`,
      },
    },
  };

  return (
    <main className={styles.page}>
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={articleSchema} />
      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroImageWrap}>
          <Image
            src={heroSrc}
            alt={article.name}
            fill
            priority
            className={styles.heroImage}
            sizes="(max-width: 900px) 100vw, 60vw"
          />
          <ShareButton itemType="article" itemId={article.slug} itemName={article.name} variant="dark" corner />
        </div>

        <div className={styles.heroPanel}>
          <h1 className={styles.title}>{article.name}</h1>

          {article.teaser ? (
            <p className={styles.teaser}>
              {renderInlineRich(article.teaser, { linkClassName: styles.teaserLink })}
            </p>
          ) : null}

          <div className={styles.meta}>
            {article.author ? <span>{article.author}</span> : null}
            {article.author && published ? <span className={styles.dot}>•</span> : null}
            {published ? <span>{published}</span> : null}
          </div>
        </div>
      </section>

      {/* BODY */}
      <section className={styles.body}>
        <article className={styles.article}>
          {blocks.map((b, i) => {
            if (b.type === "h2") {
              return (
                <h2 key={`h2-${i}`} className={styles.h2}>
                  {renderInlineRich(b.text, { linkClassName: styles.articleLink })}
                </h2>
              );
            }

            if (b.type === "image") {
              const src = article.imageUrls?.[b.index] ?? `/images/articles/${article.slug}-${b.index}.jpg`;

              return (
                <figure key={`img-${i}`} className={styles.fullBleed}>
                  <div className={styles.fullBleedInner}>
                    <div className={styles.fullBleedImageWrap}>
                      <Image
                        src={src}
                        alt={`${article.name} — photo ${b.index}`}
                        fill
                        className={styles.fullBleedImage}
                        sizes="(max-width: 1200px) 100vw, 1200px"
                      />
                    </div>
                  </div>
                </figure>
              );
            }

            if (b.type === "p") {
              return (
                <p key={`p-${i}`} className={styles.p}>
                  {b.lines.map((line, j) => (
                    <React.Fragment key={j}>
                      {renderInlineRich(line, { linkClassName: styles.articleLink })}
                      {j < b.lines.length - 1 ? <br /> : null}
                    </React.Fragment>
                  ))}
                </p>
              );
            }

            // (optional safety fallback)
            return null;

          })}
        </article>
      </section>
      {related.length > 0 && (
        <section style={{ maxWidth: 860, margin: "0 auto", padding: "8px 20px 40px" }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0b0f1a", marginBottom: 14 }}>Keep planning</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
            {related.map((a) => (
              <li key={a.slug}>
                <a href={`/articles/${a.slug}`} style={{ color: "#0b0f1a", fontWeight: 600, fontSize: 15 }}>{a.name}</a>
              </li>
            ))}
            <li>
              <a href="/trips" style={{ color: "#0b0f1a", fontWeight: 600, fontSize: 15 }}>The complete 2027 golf trip rankings</a>
            </li>
          </ul>
        </section>
      )}
      <EmailSignup
        heading="Get the 2027 rankings + booking deadlines."
        subtext="Rankings, costs and the booking windows that sell out first. No spam, unsubscribe anytime."
        buttonText="Sign up"
      />
    </main>
  );
}
