import type { Metadata } from "next";
import { Quote } from "lucide-react";
import { EnTetePublic } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";
import { FormulaireTemoignage } from "./formulaire-temoignage";
import { ListeTemoignages } from "./liste-temoignages";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.temoignages, "/temoignages");
}

export default async function TemoignagesPage() {
  const { pages } = await lireParametres();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <EnTetePublic {...pages.temoignages} icone={Quote} />
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-12 px-4 pb-20 lg:grid-cols-5 lg:px-8">
        <section aria-label="Témoignages publiés" className="lg:col-span-3">
          <ListeTemoignages />
        </section>
        <section
          id="partager"
          aria-labelledby="partager-titre"
          className="scroll-mt-24 lg:col-span-2"
        >
          <div className="lg:sticky lg:top-24">
            <h2
              id="partager-titre"
              className="font-serif text-3xl font-bold tracking-tight"
            >
              Partager mon témoignage
            </h2>
            <p className="mb-6 mt-2 text-muted-foreground">
              L&apos;équipe relit chaque témoignage avant de le publier.
            </p>
            <FormulaireTemoignage />
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
}
