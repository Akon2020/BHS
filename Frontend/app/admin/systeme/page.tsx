"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCheck, CheckCircle2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSante, updateErreur } from "@/actions/supervision";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ChoixPeriode } from "@/components/admin/choix-periode";
import { GraphiqueEvolution } from "@/components/admin/graphique-evolution";
import { ListeAdmin } from "@/components/admin/liste-admin";
import {
  CarteStat,
  EnTetePage,
  EtatVide,
  GRILLE_STATS,
} from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateHeure, formatTaille } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { ErreurSysteme, SanteSysteme } from "@/types/admin";

const FENETRES: [number, string][] = [
  [15, "15 min"],
  [60, "1 h"],
  [360, "6 h"],
  [1440, "24 h"],
];

const duree = (secondes: number): string => {
  const j = Math.floor(secondes / 86400);
  const h = Math.floor((secondes % 86400) / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  if (j) return `${j} j ${h} h`;
  return h ? `${h} h ${m} min` : `${m} min`;
};

function Jauge({
  label,
  utilise,
  total,
  detail,
}: {
  label: string;
  utilise: number;
  total: number;
  detail?: string;
}) {
  const part = total ? Math.round((utilise / total) * 100) : 0;
  const eleve = part >= 90;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {formatTaille(utilise)} sur {formatTaille(total)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={part}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-2 rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full",
            eleve ? "bg-destructive" : "bg-primary",
          )}
          style={{ width: `${Math.min(part, 100)}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {part} % utilisés{eleve ? ", à libérer rapidement" : ""}
        {detail ? `. ${detail}` : ""}
      </p>
    </div>
  );
}

export default function SystemePage() {
  const [minutes, setMinutes] = useState(60);
  const [sante, setSante] = useState<SanteSysteme | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const { version, executer } = useGestionListe();

  const charger = useCallback(async () => {
    try {
      setSante(await getSante(minutes));
      setErreur(null);
    } catch (e: any) {
      setErreur(e.message);
    }
  }, [minutes]);

  useEffect(() => {
    charger();
    const t = setInterval(charger, 30000);
    return () => clearInterval(t);
  }, [charger, version]);

  const r = sante?.requetes;
  const probleme = !sante?.base.ok || !!erreur;

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Santé du système"
        description="État du serveur, actualisé toutes les 30 secondes."
      >
        <ChoixPeriode
          label="Fenêtre d'observation"
          valeur={minutes}
          options={FENETRES}
          onChoisir={setMinutes}
        />
      </EnTetePage>

      {!sante || !r ? (
        erreur ? (
          <EtatVide icone={AlertCircle} titre={erreur}>
            <Button variant="outline" onClick={charger}>
              Réessayer
            </Button>
          </EtatVide>
        ) : (
          <div className={GRILLE_STATS} aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        )
      ) : (
        <>
          <p
            role="status"
            className={cn(
              "flex items-center gap-3 rounded-2xl border bg-card p-4 font-medium",
              probleme && "border-destructive text-destructive",
            )}
          >
            {probleme ? (
              <AlertCircle className="h-5 w-5" aria-hidden />
            ) : (
              <CheckCircle2
                className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                aria-hidden
              />
            )}
            {erreur
              ? "Le serveur ne répond plus. Les chiffres affichés sont les derniers connus."
              : sante.base.ok
                ? "Tout fonctionne : l'API et la base de données répondent."
                : `La base de données ne répond pas. ${sante.base.message || ""}`}
          </p>

          <section aria-label="Chiffres clés" className={GRILLE_STATS}>
            <CarteStat
              carte={{
                label: "Requêtes",
                valeur: r.total,
                icone: "activite",
                ton: "info",
                detail: `${r.refus.toLocaleString("fr-FR")} refusées (droits, saisies)`,
              }}
            />
            <CarteStat
              carte={{
                label: "Temps de réponse",
                valeur: `${Math.round(r.moyenneMs)} ms`,
                icone: "horloge",
                ton: r.p95Ms > 1500 ? "attention" : "succes",
                detail: `95 % sous ${Math.round(r.p95Ms)} ms`,
              }}
            />
            <CarteStat
              carte={{
                label: "Erreurs serveur",
                valeur: r.erreurs,
                icone: "refuse",
                ton: r.erreurs ? "danger" : "succes",
                detail: `${sante.erreursOuvertes} à traiter au total`,
              }}
            />
            <CarteStat
              carte={{
                label: "En marche depuis",
                valeur: duree(sante.disponibiliteSecondes),
                icone: "valide",
                ton: "succes",
                detail: `Node.js ${sante.versionNode.replace("v", "")}`,
              }}
            />
          </section>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_22rem]">
            <section className="min-w-0 rounded-2xl border bg-card p-5">
              <h2 className="mb-4 font-semibold">Requêtes reçues</h2>
              {r.evolution.length ? (
                <GraphiqueEvolution
                  titre="Requêtes reçues"
                  unite="requêtes"
                  points={r.evolution.map((e) => {
                    const heure = new Date(e.instant).toLocaleTimeString(
                      "fr-FR",
                      { hour: "2-digit", minute: "2-digit" },
                    );
                    return {
                      label: heure,
                      titre: `À partir de ${heure}`,
                      valeur: e.requetes,
                      detail: `${Math.round(e.moyenneMs)} ms en moyenne, ${e.erreurs} erreur${e.erreurs > 1 ? "s" : ""}`,
                    };
                  })}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucune requête sur cette période.
                </p>
              )}
            </section>
            <section className="space-y-6 rounded-2xl border bg-card p-5">
              <h2 className="font-semibold">Ressources</h2>
              {sante.disque && (
                <Jauge
                  label="Espace disque"
                  utilise={sante.disque.total - sante.disque.libre}
                  total={sante.disque.total}
                  detail={`Fichiers du site : ${formatTaille(sante.fichiers.taille)}`}
                />
              )}
              <Jauge
                label="Mémoire du serveur"
                utilise={sante.memoire.total - sante.memoire.libre}
                total={sante.memoire.total}
                detail={`API : ${formatTaille(sante.memoire.processus)}`}
              />
              <dl className="space-y-2 text-sm">
                {[
                  [
                    "Base de données",
                    sante.base.taille
                      ? `${formatTaille(sante.base.taille)}, ${sante.base.tables} tables`
                      : "Taille inconnue",
                  ],
                  ["Réponse de la base", `${Math.round(sante.base.latenceMs)} ms`],
                  ["Processeurs", String(sante.processeurs)],
                  ["Démarré le", formatDateHeure(sante.demarreLe)],
                ].map(([nom, valeur]) => (
                  <div key={nom} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{nom}</dt>
                    <dd className="text-right tabular-nums">{valeur}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {r.plusLentes.length > 0 && (
            <section className="rounded-2xl border bg-card p-5">
              <h2 className="font-semibold">Adresses les plus lentes</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[32rem] text-sm">
                  <thead className="text-left text-muted-foreground">
                    <tr className="border-b">
                      <th className="py-2 pr-4 font-medium">Adresse</th>
                      <th className="px-4 py-2 text-right font-medium">
                        Appels
                      </th>
                      <th className="px-4 py-2 text-right font-medium">
                        Moyenne
                      </th>
                      <th className="px-4 py-2 text-right font-medium">
                        95 % sous
                      </th>
                      <th className="py-2 pl-4 text-right font-medium">
                        Erreurs
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y tabular-nums">
                    {r.plusLentes.map((l) => (
                      <tr key={l.route}>
                        <td className="break-all py-2 pr-4 font-mono text-xs">
                          {l.route}
                        </td>
                        <td className="px-4 py-2 text-right">{l.appels}</td>
                        <td className="px-4 py-2 text-right">
                          {Math.round(l.moyenneMs)} ms
                        </td>
                        <td className="px-4 py-2 text-right">
                          {Math.round(l.p95Ms)} ms
                        </td>
                        <td className="py-2 pl-4 text-right">{l.erreurs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Erreurs enregistrées</h2>
        <ListeAdmin<ErreurSysteme>
          ressource="erreurs"
          version={version}
          cleLigne={(e) => e.idErreur}
          placeholder="Message ou adresse…"
          classeGrille="space-y-3"
          filtres={[
            {
              cle: "etat",
              tous: "Toutes les erreurs",
              defaut: "ouverte",
              options: [
                { valeur: "ouverte", label: "À traiter" },
                { valeur: "resolue", label: "Résolues" },
              ],
            },
          ]}
          carte={(e) => (
            <article className="rounded-2xl border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-medium">{e.message}</p>
                  <p className="mt-1 break-all text-sm text-muted-foreground">
                    {[e.methode, e.route].filter(Boolean).join(" ")}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Pastille ton={e.resolue ? "succes" : "danger"}>
                      {e.resolue ? "Résolue" : "À traiter"}
                    </Pastille>
                    {e.occurrences} fois, la dernière le{" "}
                    {formatDateHeure(e.derniereFois)}
                  </div>
                </div>
                <BoutonIcone
                  label={e.resolue ? "Rouvrir" : "Marquer résolue"}
                  icone={e.resolue ? RotateCcw : CheckCheck}
                  onClick={() =>
                    executer(
                      () => updateErreur(e.idErreur, !e.resolue),
                      e.resolue ? "Erreur rouverte" : "Erreur résolue",
                    )
                  }
                />
              </div>
              {e.pile && (
                <details className="mt-2">
                  <summary className="inline-flex min-h-9 cursor-pointer items-center text-sm text-muted-foreground hover:text-foreground">
                    Détail technique
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-muted p-3 text-xs">
                    {e.pile}
                  </pre>
                </details>
              )}
            </article>
          )}
          vide={{ icone: CheckCircle2, titre: "Aucune erreur" }}
        />
      </section>
    </div>
  );
}
