"use client";

import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { FormulaireContact } from "@/components/contact/formulaire-contact";
import { InfosContact } from "@/components/contact/infos-contact";
import { Paragraphes } from "@/components/en-tete-public";
import { NewsletterSubscribeForm } from "@/components/newsletter-subscribe-form";
import { ALaUneSection } from "@/components/sections/a-la-une";
import { GalerieApercuSection } from "@/components/sections/galerie-apercu";
import { HeroCarousel } from "@/components/sections/hero-carousel";
import { PriereDuJourSection } from "@/components/sections/priere-du-jour";
import { TestimonialsSection } from "@/components/sections/testimonials";
import { useParametres } from "@/contexts/parametres-context";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";

function HeroSection() {
  const { hero } = useParametres().accueil;
  return (
    <section className="relative flex min-h-[75svh] items-center justify-center overflow-hidden bg-black">
      <HeroCarousel
        images={hero.images}
        duree={hero.duree}
        assombrir={hero.assombrir}
      />
      <div className="pointer-events-none relative z-10 mx-auto max-w-7xl px-14 py-20 text-center lg:px-8">
        <h1 className="text-balance font-serif text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
          {hero.titre}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-gray-200">
          {hero.texte}
        </p>
        <div className="pointer-events-auto mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          {hero.bouton1.texte && (
            <Button asChild size="lg" className="gap-2">
              <Link href={hero.bouton1.lien}>
                {hero.bouton1.texte}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          )}
          {hero.bouton2.texte && (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
            >
              <Link href={hero.bouton2.lien}>{hero.bouton2.texte}</Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function AProposSection() {
  const { accueil, identite } = useParametres();
  const { apropos } = accueil;
  const blocs = [
    { titre: apropos.missionTitre, texte: apropos.mission },
    { titre: apropos.visionTitre, texte: apropos.vision },
  ].filter((b) => b.texte);
  return (
    <section className="bg-background py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="flex justify-center lg:justify-start">
          <Image
            src={
              mediaUrl(apropos.image) || mediaUrl(identite.logo) || LOGO_DEFAUT
            }
            alt={identite.nom}
            width={400}
            height={400}
            className="h-auto w-full max-w-md rounded-2xl"
          />
        </div>
        <div className="space-y-6">
          <h2 className="font-serif text-4xl font-bold tracking-tight text-primary">
            {apropos.titre}
          </h2>
          <Paragraphes
            texte={apropos.texte}
            className="space-y-4 leading-relaxed text-muted-foreground"
          />
          {blocs.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {blocs.map((b) => (
                <div key={b.titre} className="rounded-2xl bg-muted/40 p-6">
                  <h3 className="font-serif text-xl font-bold">{b.titre}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {b.texte}
                  </p>
                </div>
              ))}
            </div>
          )}
          {apropos.bouton && (
            <Button asChild size="lg" className="gap-2">
              <Link href="/a-propos">
                {apropos.bouton}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection() {
  const { newsletter } = useParametres().accueil;
  return (
    <section className="bg-primary py-20 text-primary-foreground sm:py-24">
      <div className="mx-auto max-w-2xl px-4 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
          <Mail className="h-8 w-8" aria-hidden />
        </div>
        <h2 className="mt-6 font-serif text-3xl font-bold sm:text-4xl">
          {newsletter.titre}
        </h2>
        <p className="mb-8 mt-4 text-lg leading-relaxed opacity-90">
          {newsletter.texte}
        </p>
        <NewsletterSubscribeForm variant="home" />
        <p className="mt-4 text-sm opacity-80">{newsletter.mention}</p>
      </div>
    </section>
  );
}

function ContactSection() {
  const { contact } = useParametres().accueil;
  return (
    <section className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="mb-14 text-center">
          <h2 className="font-serif text-4xl font-bold tracking-tight">
            {contact.titre}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
            {contact.texte}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <InfosContact />
          </div>
          <div className="h-fit rounded-2xl border bg-card p-6 shadow-sm sm:p-8 lg:col-span-3">
            <h3 className="mb-6 font-serif text-2xl font-bold">
              Envoyez-nous un message
            </h3>
            <FormulaireContact />
          </div>
        </div>
      </div>
    </section>
  );
}

const SECTIONS: Record<string, React.ComponentType> = {
  alaune: ALaUneSection,
  priere: PriereDuJourSection,
  galerie: GalerieApercuSection,
  apropos: AProposSection,
  temoignages: TestimonialsSection,
  newsletter: NewsletterSection,
  contact: ContactSection,
};

/** Accueil : l'ordre et la visibilité des blocs viennent des paramètres. */
export default function HomePage() {
  const { sections } = useParametres().accueil;
  return (
    <div className="flex flex-col">
      <Header />
      <HeroSection />
      {sections
        .filter((s) => s.visible && SECTIONS[s.cle])
        .map((s) => {
          const Section = SECTIONS[s.cle];
          return (
            <Fragment key={s.cle}>
              <Section />
            </Fragment>
          );
        })}
      <Footer />
    </div>
  );
}
