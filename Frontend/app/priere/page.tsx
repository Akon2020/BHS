import type { Metadata } from "next";
import { Flame, HeartHandshake, Lock } from "lucide-react";

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { PriereForm } from "@/components/priere/priere-form";
import { IntentionsAujourdhui } from "./intentions-aujourdhui";
import { EnTetePublic } from "@/components/en-tete-public";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.priere, "/priere");
}

const engagements = [
  {
    icon: HeartHandshake,
    titre: "Portée chaque jour",
    texte:
      "Chaque intention reçue est confiée à notre équipe de prière et planifiée pour un jour précis.",
  },
  {
    icon: Lock,
    titre: "Confidentielle par défaut",
    texte:
      "Rien n'est publié sans votre accord. Votre email n'est jamais affiché.",
  },
];

export default async function PrierePage() {
  const { pages } = await lireParametres();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <EnTetePublic {...pages.priere} icone={Flame} />

      <div className="mx-auto grid grid-cols-1 w-full max-w-7xl gap-12 px-4 pb-20 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <section aria-labelledby="aujourdhui-titre">
          <IntentionsAujourdhui />

          <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {engagements.map(({ icon: Icon, titre, texte }) => (
              <li key={titre} className="rounded-xl bg-muted/40 p-5">
                <Icon className="h-5 w-5 text-primary" aria-hidden />
                <p className="mt-3 font-semibold">{titre}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {texte}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="deposer"
          aria-labelledby="deposer-titre"
          className="scroll-mt-24"
        >
          <h2
            id="deposer-titre"
            className="font-serif text-3xl font-bold tracking-tight"
          >
            Confier une intention
          </h2>
          <p className="mb-6 mt-2 text-muted-foreground">
            Pour un proche, une épreuve, une action de grâce, un
            discernement…
          </p>
          <PriereForm />
        </section>
      </div>

      <Footer />
    </div>
  );
}
