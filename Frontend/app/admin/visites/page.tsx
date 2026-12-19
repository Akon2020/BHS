"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getVisites } from "@/actions/supervision";
import { BoutonExport } from "@/components/admin/bouton-export";
import { ChoixPeriode } from "@/components/admin/choix-periode";
import {
  GraphiqueEvolution,
  Repartition,
} from "@/components/admin/graphique-evolution";
import {
  CarteStat,
  EnTetePage,
  EtatVide,
  GRILLE_STATS,
} from "@/components/admin/page-admin";
import { depuisIso } from "@/lib/dates";
import { formatDateLongue } from "@/lib/media";
import { nomPays } from "@/lib/pays";
import { cn } from "@/lib/utils";
import type { LigneVisites, StatistiquesVisites } from "@/types/admin";

const PERIODES: [number, string][] = [
  [1, "Aujourd'hui"],
  [7, "7 jours"],
  [30, "30 jours"],
  [90, "3 mois"],
  [365, "1 an"],
];

const APPAREILS: Record<string, string> = {
  mobile: "Téléphone",
  tablette: "Tablette",
  ordinateur: "Ordinateur",
};

const pluriel = (n: number, mot: string) =>
  `${n.toLocaleString("fr-FR")} ${mot}${n > 1 ? "s" : ""}`;

/** « 12 % de plus que la période précédente ». */
const comparer = (actuel: number, avant: number): string => {
  if (!avant) return "pas de période comparable";
  const ecart = Math.round(((actuel - avant) / avant) * 100);
  if (!ecart) return "comme la période précédente";
  return `${Math.abs(ecart)} % de ${ecart > 0 ? "plus" : "moins"} que la période précédente`;
};

const lignes = (
  source: LigneVisites[],
  nommer: (cle: string) => string,
  limite = 8,
) =>
  source.slice(0, limite).map((l) => ({
    label: nommer(l.cle),
    valeur: Number(l.visiteurs),
    detail: pluriel(Number(l.vues), "page vue").replace("page vues", "pages vues"),
  }));

export default function VisitesPage() {
  const [jours, setJours] = useState(30);
  const [stats, setStats] = useState<StatistiquesVisites | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      setStats(await getVisites(jours));
      setErreur(null);
    } catch (e: any) {
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }, [jours]);

  useEffect(() => {
    charger();
    // Le nombre de visiteurs en ligne évolue en continu.
    const t = setInterval(charger, 60000);
    return () => clearInterval(t);
  }, [charger]);

  const points = (stats?.evolution || []).map((l) => {
    const heure = l.cle.length === 2;
    return {
      label: heure
        ? `${Number(l.cle)} h`
        : depuisIso(l.cle).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          }),
      titre: heure
        ? `De ${Number(l.cle)} h à ${Number(l.cle) + 1} h`
        : formatDateLongue(l.cle),
      valeur: l.vues,
      detail: pluriel(l.visiteurs, "visiteur"),
    };
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Visites du site"
        description="Mesurées sans cookie et sans conserver l'adresse des visiteurs. Les pages de l'administration ne sont pas comptées."
      >
        <BoutonExport rapport="visites" />
      </EnTetePage>
      <ChoixPeriode
        label="Période"
        valeur={jours}
        options={PERIODES}
        onChoisir={setJours}
      />

      {erreur && !stats ? (
        <EtatVide icone={AlertCircle} titre={erreur}>
          <Button variant="outline" onClick={charger}>
            Réessayer
          </Button>
        </EtatVide>
      ) : !stats ? (
        <div className="space-y-6" aria-busy="true">
          <div className={GRILLE_STATS}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : (
        <div
          className={cn(
            "space-y-6 transition-opacity",
            chargement && stats.jours !== jours && "opacity-60",
          )}
        >
          {!stats.suiviActif && (
            <p className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-4 text-sm">
              <EyeOff className="h-4 w-4 text-muted-foreground" aria-hidden />
              La mesure des visites est désactivée.
              <Link
                href="/admin/settings?section=securite"
                className="font-medium text-primary hover:underline"
              >
                Ouvrir les paramètres
              </Link>
            </p>
          )}
          <section aria-label="Chiffres clés" className={GRILLE_STATS}>
            <CarteStat
              carte={{
                label: "Visiteurs",
                valeur: stats.visiteurs,
                icone: "users",
                ton: "primaire",
                detail: comparer(stats.visiteurs, stats.precedent.visiteurs),
              }}
            />
            <CarteStat
              carte={{
                label: "Pages vues",
                valeur: stats.vues,
                icone: "document",
                ton: "info",
                detail: comparer(stats.vues, stats.precedent.vues),
              }}
            />
            <CarteStat
              carte={{
                label: "Pages par visiteur",
                valeur: (stats.visiteurs
                  ? stats.vues / stats.visiteurs
                  : 0
                ).toLocaleString("fr-FR", { maximumFractionDigits: 1 }),
                icone: "tendance",
                ton: "attention",
              }}
            />
            <CarteStat
              carte={{
                label: "En ligne",
                valeur: stats.enLigne,
                icone: "activite",
                ton: "succes",
                detail: "ces 5 dernières minutes",
              }}
            />
          </section>

          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-4 font-semibold">
              Pages vues {jours === 1 ? "par heure" : "par jour"}
            </h2>
            <GraphiqueEvolution
              titre={`Pages vues ${jours === 1 ? "par heure" : "par jour"}`}
              unite="pages vues"
              points={points}
            />
          </section>

          <p className="text-sm text-muted-foreground">
            Les classements ci-dessous comptent les visiteurs.
          </p>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Repartition
              titre="Pays"
              lignes={lignes(stats.pays, nomPays, 12)}
              vide="Aucune visite sur cette période."
            />
            <Repartition
              titre="Pages les plus vues"
              lignes={lignes(
                stats.pages,
                (c) => (c === "/" ? "Accueil" : decodeURIComponent(c)),
                12,
              )}
              vide="Aucune visite sur cette période."
            />
            <Repartition
              titre="Provenance"
              lignes={lignes(stats.provenances, (c) => c || "Accès direct")}
              vide="Aucune visite sur cette période."
            />
            <Repartition
              titre="Appareils"
              lignes={lignes(
                stats.appareils,
                (c) => APPAREILS[c.toLowerCase()] || c || "Inconnu",
              )}
              vide="Aucune visite sur cette période."
            />
            <Repartition
              titre="Navigateurs"
              lignes={lignes(stats.navigateurs, (c) => c || "Inconnu")}
              vide="Aucune visite sur cette période."
            />
            <Repartition
              titre="Systèmes"
              lignes={lignes(stats.systemes, (c) => c || "Inconnu")}
              vide="Aucune visite sur cette période."
            />
          </div>
        </div>
      )}
    </div>
  );
}
