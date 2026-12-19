import type { Metadata } from "next";
import { FormulaireContact } from "@/components/contact/formulaire-contact";
import { InfosContact } from "@/components/contact/infos-contact";
import { EnTetePublic } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.contact, "/contact");
}

export default async function ContactPage() {
  const { pages } = await lireParametres();
  return (
    <div className="flex flex-col">
      <Header />
      <EnTetePublic {...pages.contact} />
      <section className="pb-20 pt-6">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-2">
            <InfosContact />
          </div>
          <div className="h-fit rounded-2xl border bg-card p-6 shadow-sm sm:p-8 lg:col-span-3">
            <h2 className="mb-6 font-serif text-2xl font-bold">
              Envoyez-nous un message
            </h2>
            <FormulaireContact />
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
