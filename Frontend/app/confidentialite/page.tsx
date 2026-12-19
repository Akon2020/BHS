import type { Metadata } from "next";
import { EnTetePublic, Paragraphes } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

const TITRE = "Politique de confidentialité";

export const generateMetadata = (): Promise<Metadata> =>
  metadonneesPage({ titre: TITRE }, "/confidentialite");

export default async function Page() {
  const { legal } = await lireParametres();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <EnTetePublic titre={TITRE} />
      <Paragraphes
        texte={legal.confidentialite}
        className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 pb-20 leading-relaxed text-muted-foreground"
      />
      <Footer />
    </div>
  );
}
