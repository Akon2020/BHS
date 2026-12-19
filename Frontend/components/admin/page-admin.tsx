"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getStatistiques } from "@/actions/admin";
import { iconeAdmin } from "@/components/admin/icones";
import { formatTaille } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { CarteStatistique, TonCarte } from "@/types/admin";

interface EnTetePageProps {
  titre: string;
  description?: string;
  children?: React.ReactNode;
}

/** Titre, phrase d'explication et actions d'un écran de l'administration. */
export function EnTetePage({ titre, description, children }: EnTetePageProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
          {titre}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
      )}
    </div>
  );
}

const TONS: Record<TonCarte | "neutre", string> = {
  neutre: "bg-muted text-muted-foreground",
  primaire: "bg-primary/10 text-primary",
  succes: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  attention: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  danger: "bg-red-500/10 text-red-700 dark:text-red-400",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
};

const afficher = (c: CarteStatistique) => {
  if (c.format === "octets") return formatTaille(c.valeur);
  return typeof c.valeur === "number"
    ? c.valeur.toLocaleString("fr-FR")
    : c.valeur;
};

export function CarteStat({ carte }: { carte: CarteStatistique }) {
  const Icone = iconeAdmin(carte.icone);
  const valeur = afficher(carte);
  return (
    <div className="flex h-full items-start justify-between gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <dl className="min-w-0">
        <dt className="text-sm text-muted-foreground">{carte.label}</dt>
        <dd
          className={cn(
            "mt-1 break-words font-bold tabular-nums tracking-tight",
            valeur.length > 9 ? "text-lg" : "text-2xl sm:text-3xl",
          )}
        >
          {valeur}
        </dd>
        {carte.detail && (
          <dd className="mt-1 text-xs text-muted-foreground">{carte.detail}</dd>
        )}
      </dl>
      <span
        className={cn(
          "hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex",
          TONS[carte.ton || "neutre"],
        )}
      >
        <Icone className="h-5 w-5" aria-hidden />
      </span>
    </div>
  );
}

export const GRILLE_STATS = "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4";

interface CartesStatsProps {
  section: string;
  /** Incrémenter cette valeur recalcule les cartes. */
  version?: number;
}

/** Les quatre chiffres clés d'une section. */
export function CartesStats({ section, version = 0 }: CartesStatsProps) {
  const [cartes, setCartes] = useState<CarteStatistique[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    getStatistiques(section)
      .then((c) => {
        if (!actif) return;
        setCartes(c);
        setErreur(false);
      })
      .catch(() => actif && setErreur(true));
    return () => {
      actif = false;
    };
  }, [section, version]);

  // Les chiffres sont un complément : leur absence ne bloque pas l'écran.
  if (erreur && !cartes) return null;

  return (
    <section aria-label="Chiffres clés" className={GRILLE_STATS}>
      {cartes
        ? cartes.map((c) => <CarteStat key={c.label} carte={c} />)
        : Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl sm:h-28" />
          ))}
    </section>
  );
}

interface EtatVideProps {
  icone?: React.ComponentType<{ className?: string }>;
  titre: string;
  texte?: string;
  children?: React.ReactNode;
}

export function EtatVide({
  icone: Icone,
  titre,
  texte,
  children,
}: EtatVideProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      {Icone && <Icone className="h-10 w-10 text-muted-foreground/50" />}
      <p className="mt-4 font-medium">{titre}</p>
      {texte && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{texte}</p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
