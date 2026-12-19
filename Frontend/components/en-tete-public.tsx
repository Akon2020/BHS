import type { LucideIcon } from "lucide-react";

interface EnTetePublicProps {
  titre: string;
  texte?: string;
  icone?: LucideIcon;
  children?: React.ReactNode;
}

/** Bandeau de titre commun aux pages publiques. */
export function EnTetePublic({
  titre,
  texte,
  icone: Icone,
  children,
}: EnTetePublicProps) {
  return (
    <section className="bg-gradient-to-b from-muted/40 to-background py-14 md:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center">
        {Icone && (
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Icone className="h-7 w-7 text-primary" aria-hidden />
          </div>
        )}
        <h1 className="text-balance font-serif text-4xl font-bold tracking-tight sm:text-5xl">
          {titre}
        </h1>
        {texte && (
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
            {texte}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

/** Texte saisi dans l'administration : une ligne vide sépare les paragraphes. */
export function Paragraphes({
  texte,
  className,
}: {
  texte: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {texte
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((p, i) =>
          p.startsWith("# ") ? (
            <h2
              key={i}
              className="pt-4 font-serif text-2xl font-bold text-foreground"
            >
              {p.slice(2)}
            </h2>
          ) : (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ),
        )}
    </div>
  );
}
