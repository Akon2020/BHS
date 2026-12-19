import type { Metadata } from "next";
import Link from "next/link";
import { EnTetePublic } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { icone } from "@/lib/icones";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { services } = await lireParametres();
  return metadonneesPage(
    { titre: services.titre, texte: services.introduction },
    "/services",
  );
}

export default async function ServicesPage() {
  const { services } = await lireParametres();
  return (
    <div className="flex flex-col">
      <Header />
      <EnTetePublic titre={services.titre} texte={services.introduction} />

      <section className="py-12 sm:py-16">
        <ul className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 md:grid-cols-2 lg:grid-cols-3 lg:px-8">
          {services.elements.map((s) => {
            const Icone = icone(s.icone);
            return (
              <li
                key={s.titre}
                className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Icone className="h-6 w-6 text-primary" aria-hidden />
                </div>
                <h2 className="mt-5 text-lg font-semibold">{s.titre}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {s.description}
                </p>
                {s.horaire && (
                  <p className="mt-5 w-fit rounded-lg bg-muted px-3 py-2 text-xs font-medium text-muted-foreground">
                    {s.horaire}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-muted/30 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <h2 className="font-serif text-3xl font-bold">
            {services.appelTitre}
          </h2>
          <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
            {services.appelTexte}
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/contact">{services.appelBouton}</Link>
          </Button>
        </div>
      </section>
      <Footer />
    </div>
  );
}
