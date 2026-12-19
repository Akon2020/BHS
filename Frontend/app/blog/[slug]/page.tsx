import type { Metadata } from "next";
import { headers } from "next/headers";
import BlogPostClient from "./blog-post-client";
import type { Blog } from "@/types/user";
import { mediaUrl } from "@/lib/media";
import { lireParametres } from "@/lib/parametres-serveur";

interface BlogPageProps {
  params: Promise<{ slug: string }>;
}

interface BlogBySlugResponse {
  blog?: Blog;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string, max = 180): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}...`;
}

function resolveImageUrl(imageUne?: string): string | undefined {
  if (!imageUne) return undefined;
  if (imageUne.startsWith("http://") || imageUne.startsWith("https://")) {
    return imageUne;
  }
  if (!API_BASE_URL) return undefined;
  return `${API_BASE_URL}/${imageUne.replace(/^\/+/, "")}`;
}

async function getBlogBySlugServer(slug: string): Promise<Blog | null> {
  if (!slug || !API_BASE_URL) return null;

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/blogs/slug/${encodeURIComponent(slug)}`,
      {
        next: { revalidate: 120 },
      },
    );

    if (!res.ok) return null;

    const data = (await res.json()) as BlogBySlugResponse;
    return data.blog ?? null;
  } catch {
    return null;
  }
}

function getOriginFromHeaders(allHeaders: Headers): string | undefined {
  const forwardedHost = allHeaders.get("x-forwarded-host");
  const host = forwardedHost || allHeaders.get("host");
  if (!host) return undefined;

  const forwardedProto = allHeaders.get("x-forwarded-proto");
  const proto = forwardedProto || "https";
  return `${proto}://${host}`;
}

export async function generateMetadata({
  params,
}: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { identite } = await lireParametres();
  const blog = await getBlogBySlugServer(slug);

  if (!blog) {
    return {
      title: `Article introuvable | ${identite.nom}`,
      description: "L'article demandé est introuvable.",
      robots: { index: false, follow: false },
    };
  }

  const description = truncate(
    blog.extrait || stripHtml(blog.contenu) || blog.titre,
    180,
  );
  const imageUrl = resolveImageUrl(blog.imageUne);
  const origin = getOriginFromHeaders(await headers());
  const pageUrl = origin ? `${origin}/blog/${blog.slug}` : `/blog/${blog.slug}`;

  return {
    title: `${blog.titre} | ${identite.nom}`,
    description,
    alternates: {
      canonical: `/blog/${blog.slug}`,
    },
    openGraph: {
      type: "article",
      url: pageUrl,
      title: blog.titre,
      description,
      siteName: identite.nom,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: blog.titre,
            },
          ]
        : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: blog.titre,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPageProps) {
  const { slug } = await params;
  const { identite } = await lireParametres();
  const blog = await getBlogBySlugServer(slug);

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://burningheartihs.org"
  ).replace(/\/$/, "");

  const jsonLd = blog
    ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: blog.titre,
        description: truncate(
          blog.extrait || stripHtml(blog.contenu) || blog.titre,
          200,
        ),
        image: resolveImageUrl(blog.imageUne),
        datePublished: blog.createdAt,
        dateModified: blog.updatedAt || blog.createdAt,
        author: {
          "@type": "Person",
          name: blog.auteur?.nomComplet || identite.nom,
        },
        publisher: {
          "@type": "Organization",
          name: identite.nom,
          logo: {
            "@type": "ImageObject",
            url: mediaUrl(identite.logo) || `${siteUrl}/images/logon.png`,
          },
        },
        mainEntityOfPage: `${siteUrl}/blog/${blog.slug}`,
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <BlogPostClient slug={slug} />
    </>
  );
}
