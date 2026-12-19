import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import SearchClient from "./search-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return { ...(await metadonneesPage(pages.recherche, "/recherche")), robots: { index: false, follow: true } };
}

export default function RecherchePage() {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 lg:px-8">
        <Suspense fallback={null}>
          <SearchClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
