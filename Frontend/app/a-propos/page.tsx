import type { Metadata } from "next";
import { EnTetePublic, Paragraphes } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { DepartmentsSection } from "@/components/sections/departments";
import { Card, CardContent } from "@/components/ui/card";
import { icone } from "@/lib/icones";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { apropos } = await lireParametres();
  return metadonneesPage(
    { titre: "À propos", texte: apropos.introduction },
    "/a-propos",
  );
}

export default async function AboutPage() {
  const { apropos } = await lireParametres();
  return (
    <div className="flex flex-col">
      <Header />
      <EnTetePublic titre={apropos.titre} texte={apropos.introduction} />

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="font-serif text-3xl font-bold">
            {apropos.histoireTitre}
          </h2>
          <Paragraphes
            texte={apropos.histoire}
            className="mt-6 space-y-4 text-pretty leading-relaxed text-muted-foreground"
          />
        </div>
      </section>

      {apropos.valeurs.length > 0 && (
        <section className="bg-muted/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <div className="text-center">
              <h2 className="font-serif text-3xl font-bold">
                {apropos.valeursTitre}
              </h2>
              <p className="mt-4 text-pretty text-muted-foreground">
                {apropos.valeursTexte}
              </p>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {apropos.valeurs.map((v) => {
                const Icone = icone(v.icone);
                return (
                  <Card key={v.titre} className="border-none bg-card py-0">
                    <CardContent className="p-6 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                        <Icone className="h-8 w-8 text-primary" aria-hidden />
                      </div>
                      <h3 className="mt-4 font-semibold">{v.titre}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {v.texte}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {apropos.departements.length > 0 && (
        <DepartmentsSection contenu={apropos} />
      )}

      {apropos.mission && (
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="font-serif text-3xl font-bold">
              {apropos.missionTitre}
            </h2>
            <p className="mt-6 text-pretty text-lg leading-relaxed text-muted-foreground">
              {apropos.mission}
            </p>
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
}
