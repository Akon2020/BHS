import type { Metadata } from "next";
import BlogListClient from "./blog-list-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.blog, "/blog");
}

export default function BlogPage() {
  return <BlogListClient />;
}
