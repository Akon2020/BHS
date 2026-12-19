"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Loader2,
  Lock,
  Plus,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import { getRendezVous } from "@/actions/agenda";
import { deleteAnniversaire, getAnniversaires } from "@/actions/anniversaire";
import { deleteEntreeCalendrier, getEntreesCalendrier } from "@/actions/calendrier";
import { getAllEventsAdmin } from "@/actions/event";
import { FormulaireAnniversaire } from "@/components/admin/formulaire-anniversaire";
import {
  CartesStats,
  EnTetePage,
  EtatVide,
} from "@/components/admin/page-admin";
import { useAuth } from "@/hooks/useAuth";
import { useGestionListe } from "@/hooks/useGestionListe";
import {
  MOIS,
  ajouterJours,
  aujourdhuiBukavu,
  depuisIso,
  lundiDe,
  versIso,
} from "@/lib/dates";
import { formatDateLongue } from "@/lib/media";
import { cn } from "@/lib/utils";
import type {
  Anniversaire,
  EntreeCalendrier,
  Evenement,
  RendezVous,
} from "@/types/user";
import { DetailElement } from "./detail-element";
import {
  TYPES,
  construireElements,
  type ElementCalendrier,
  type TypeElement,
} from "./elements";
import { ModaleAjout } from "./modale-ajout";

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MAX_PAR_JOUR = 3;

function Puce({
  element,
  onOuvrir,
}: {
  element: ElementCalendrier;
  onOuvrir: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOuvrir();
      }}
      title={element.titre}
      className={cn(
        "flex w-full items-center gap-1 truncate rounded-md px-1.5 py-1 text-left text-xs transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        TYPES[element.type].fond,
      )}
    >
      {element.entree?.visibilite === "personnel" && (
        <Lock className="h-3 w-3 shrink-0" aria-label="Personnel" />
      )}
      {element.heureDebut && (
        <span className="shrink-0 font-medium tabular-nums">
          {element.heureDebut.slice(0, 5)}
        </span>
      )}
      <span className="truncate">{element.titre}</span>
    </button>
  );
}

export default function CalendrierPage() {
  const { user } = useAuth();
  const aujourdhui = aujourdhuiBukavu();
  const [mois, setMois] = useState(`${aujourdhui.slice(0, 7)}-01`);
  const [vue, setVue] = useState<"mois" | "liste">("mois");
  const [masques, setMasques] = useState<TypeElement[]>([]);
  const [q, setQ] = useState("");
  const [jourOuvert, setJourOuvert] = useState(aujourdhui);

  const [evenements, setEvenements] = useState<Evenement[]>([]);
  const [rdvs, setRdvs] = useState<RendezVous[]>([]);
  const [anniversaires, setAnniversaires] = useState<Anniversaire[]>([]);
  const [entrees, setEntrees] = useState<EntreeCalendrier[]>([]);
  const [chargement, setChargement] = useState(true);

  const [detail, setDetail] = useState<ElementCalendrier | null>(null);
  const [ajout, setAjout] = useState<{
    date: string;
    entree?: EntreeCalendrier;
  } | null>(null);
  const [anniversaire, setAnniversaire] = useState<{
    date?: string;
    fiche?: Anniversaire;
  } | null>(null);

  const gestion = useGestionListe<ElementCalendrier>({
    titre: "Supprimer cet élément ?",
    description: (e) =>
      e.anniversaire
        ? `La fiche de ${e.anniversaire.nom} disparaîtra aussi de la partie Anniversaires.`
        : `« ${e.titre} » sera retiré du calendrier.`,
    supprimer: async (e) => {
      if (e.anniversaire) {
        await deleteAnniversaire(e.anniversaire.idAnniversaire);
      } else if (e.entree) {
        await deleteEntreeCalendrier(e.entree.idEntree);
      }
      setDetail(null);
    },
    succes: "Supprimé du calendrier",
  });

  // Six semaines complètes autour du mois affiché.
  const debut = lundiDe(mois);
  const fin = ajouterJours(debut, 41);
  const jours = useMemo(
    () => Array.from({ length: 42 }, (_, i) => ajouterJours(debut, i)),
    [debut],
  );

  const charger = useCallback(async () => {
    setChargement(true);
    const [ev, rv, an, en] = await Promise.allSettled([
      getAllEventsAdmin({ startDate: debut, endDate: fin, limit: 100 }),
      getRendezVous(),
      getAnniversaires(),
      getEntreesCalendrier(),
    ]);
    if (ev.status === "fulfilled") setEvenements(ev.value.events);
    if (rv.status === "fulfilled") setRdvs(rv.value.rendezVous);
    if (an.status === "fulfilled") setAnniversaires(an.value.anniversaires);
    if (en.status === "fulfilled") setEntrees(en.value.entrees);
    if ([ev, rv, an, en].some((r) => r.status === "rejected")) {
      toast({
        variant: "destructive",
        title: "Calendrier incomplet",
        description: "Une partie des dates n'a pas pu être chargée.",
      });
    }
    setChargement(false);
  }, [debut, fin]);

  useEffect(() => {
    charger();
  }, [charger, gestion.version]);

  const elements = useMemo(() => {
    const texte = q.trim().toLowerCase();
    return construireElements(
      { evenements, rdvs, anniversaires, entrees },
      debut,
      fin,
    ).filter(
      (e) =>
        !masques.includes(e.type) &&
        (!texte ||
          `${e.titre} ${e.lieu || ""}`.toLowerCase().includes(texte)),
    );
  }, [evenements, rdvs, anniversaires, entrees, debut, fin, masques, q]);

  const parJour = useMemo(() => {
    const carte = new Map<string, ElementCalendrier[]>();
    elements.forEach((e) => carte.set(e.date, [...(carte.get(e.date) || []), e]));
    return carte;
  }, [elements]);

  const prefixe = mois.slice(0, 7);
  const duMois = elements.filter((e) => e.date.startsWith(prefixe));
  const joursListe = [...new Set(duMois.map((e) => e.date))];

  const changerMois = (delta: number) => {
    const d = depuisIso(mois);
    const iso = versIso(new Date(d.getFullYear(), d.getMonth() + delta, 1));
    setMois(iso);
    setJourOuvert(iso);
  };

  const modifiable =
    !!detail?.anniversaire ||
    (!!detail?.entree &&
      (detail.entree.createdBy === user?.idUtilisateur ||
        user?.role === "admin"));

  const modifier = () => {
    if (detail?.anniversaire) setAnniversaire({ fiche: detail.anniversaire });
    if (detail?.entree) {
      setAjout({ date: detail.date, entree: detail.entree });
    }
    setDetail(null);
  };

  const ligne = (e: ElementCalendrier) => (
    <li key={e.cle}>
      <button
        type="button"
        onClick={() => setDetail(e)}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={cn("h-2.5 w-2.5 shrink-0 rounded-full", TYPES[e.type].point)}
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{e.titre}</span>
          <span className="block text-sm text-muted-foreground">
            {[
              e.heureDebut?.slice(0, 5) || "Toute la journée",
              e.lieu,
              e.entree?.visibilite === "personnel" && "Personnel",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </button>
    </li>
  );

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Calendrier"
        description="Événements, rendez-vous, anniversaires et entrées de l'équipe réunis."
      >
        <Button
          onClick={() =>
            setAjout({
              date: aujourdhui.startsWith(prefixe) ? aujourdhui : mois,
            })
          }
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Ajouter
        </Button>
      </EnTetePage>
      <CartesStats section="calendrier" version={gestion.version} />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="bg-card"
            onClick={() => changerMois(-1)}
            aria-label="Mois précédent"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="bg-card"
            onClick={() => changerMois(1)}
            aria-label="Mois suivant"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="px-2 text-lg sm:min-w-40 sm:px-3 font-semibold" aria-live="polite">
            {MOIS[Number(mois.slice(5, 7)) - 1]} {mois.slice(0, 4)}
          </h2>
          <Button
            variant="ghost"
            className="px-2 sm:px-4"
            onClick={() => {
              setMois(`${aujourdhui.slice(0, 7)}-01`);
              setJourOuvert(aujourdhui);
            }}
          >
            Aujourd&apos;hui
          </Button>
          {chargement && (
            <Loader2
              className="h-4 w-4 animate-spin text-muted-foreground"
              aria-label="Chargement"
            />
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 sm:w-60">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Filtrer le mois affiché"
              placeholder="Filtrer ce mois…"
              className="bg-card pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div
            role="group"
            aria-label="Affichage"
            className="flex rounded-lg border bg-card p-0.5"
          >
            {(
              [
                ["mois", "Mois", CalendarDays],
                ["liste", "Liste", List],
              ] as const
            ).map(([cle, label, Icone]) => (
              <Button
                key={cle}
                size="sm"
                variant={vue === cle ? "secondary" : "ghost"}
                aria-pressed={vue === cle}
                className="flex-1 gap-2"
                onClick={() => setVue(cle)}
              >
                <Icone className="h-4 w-4" aria-hidden />
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(TYPES) as TypeElement[]).map((t) => {
          const visible = !masques.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={visible}
              onClick={() =>
                setMasques((m) =>
                  visible ? [...m, t] : m.filter((x) => x !== t),
                )
              }
              className={cn(
                "flex min-h-9 items-center gap-2 rounded-full border bg-card px-3 text-sm transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !visible && "text-muted-foreground line-through opacity-60",
              )}
            >
              <span className={cn("h-2.5 w-2.5 rounded-full", TYPES[t].point)} />
              {TYPES[t].label}
            </button>
          );
        })}
      </div>

      {vue === "mois" ? (
        <>
          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-medium text-muted-foreground">
              {JOURS.map((j) => (
                <div key={j} className="py-2.5">
                  {j}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {jours.map((jour, i) => {
                const liste = parJour.get(jour) || [];
                const horsMois = !jour.startsWith(prefixe);
                return (
                  <div
                    key={jour}
                    className={cn(
                      "group relative min-h-14 border-b border-r p-1 sm:min-h-28 sm:p-1.5",
                      i % 7 === 6 && "border-r-0",
                      i >= 35 && "border-b-0",
                      horsMois && "bg-muted/30",
                      jour === jourOuvert && "max-sm:bg-primary/5",
                    )}
                  >
                    {/* Téléphone : toucher un jour affiche sa liste dessous. */}
                    <button
                      type="button"
                      className="absolute inset-0 sm:hidden"
                      aria-label={`${formatDateLongue(jour)}, ${liste.length} élément${liste.length > 1 ? "s" : ""}`}
                      onClick={() => setJourOuvert(jour)}
                    />
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full text-sm tabular-nums",
                          horsMois && "text-muted-foreground/60",
                          jour === aujourdhui &&
                            "bg-primary font-semibold text-primary-foreground",
                        )}
                      >
                        {Number(jour.slice(8))}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAjout({ date: jour })}
                        aria-label={`Ajouter le ${formatDateLongue(jour)}`}
                        className="hidden h-7 w-7 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:bg-muted focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:flex"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-1 hidden space-y-1 sm:block">
                      {liste.slice(0, MAX_PAR_JOUR).map((e) => (
                        <Puce
                          key={e.cle}
                          element={e}
                          onOuvrir={() => setDetail(e)}
                        />
                      ))}
                      {liste.length > MAX_PAR_JOUR && (
                        <button
                          type="button"
                          onClick={() => {
                            setJourOuvert(jour);
                            setVue("liste");
                          }}
                          className="w-full rounded-md px-1.5 py-0.5 text-left text-xs text-muted-foreground hover:bg-muted"
                        >
                          {liste.length - MAX_PAR_JOUR} de plus
                        </button>
                      )}
                    </div>
                    <div className="mt-1 flex justify-center gap-0.5 sm:hidden">
                      {liste.slice(0, 4).map((e) => (
                        <span
                          key={e.cle}
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            TYPES[e.type].point,
                          )}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <section
            className="rounded-2xl border bg-card p-3 sm:hidden"
            aria-live="polite"
          >
            <div className="flex items-center justify-between px-3 py-1">
              <h3 className="font-semibold first-letter:uppercase">
                {formatDateLongue(jourOuvert)}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Ajouter ce jour"
                onClick={() => setAjout({ date: jourOuvert })}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {parJour.get(jourOuvert)?.length ? (
              <ul>{parJour.get(jourOuvert)!.map(ligne)}</ul>
            ) : (
              <p className="px-3 py-4 text-sm text-muted-foreground">
                Rien de prévu ce jour-là.
              </p>
            )}
          </section>
        </>
      ) : joursListe.length ? (
        <div className="space-y-4">
          {joursListe.map((jour) => (
            <section key={jour} className="rounded-2xl border bg-card p-3">
              <h3
                className={cn(
                  "px-3 py-1 text-sm font-semibold first-letter:uppercase",
                  jour === aujourdhui && "text-primary",
                )}
              >
                {formatDateLongue(jour)}
              </h3>
              <ul>{parJour.get(jour)!.map(ligne)}</ul>
            </section>
          ))}
        </div>
      ) : (
        <EtatVide
          icone={CalendarDays}
          titre="Rien à afficher ce mois-ci"
          texte="Changez de mois, ou vérifiez les filtres."
        />
      )}

      <DetailElement
        element={detail}
        modifiable={modifiable}
        onClose={() => setDetail(null)}
        onModifier={modifier}
        onSupprimer={() => gestion.demanderSuppression(detail)}
      />
      <ModaleAjout
        ouvert={!!ajout}
        onClose={() => setAjout(null)}
        date={ajout?.date || aujourdhui}
        entree={ajout?.entree}
        onEnregistre={gestion.recharger}
        onAnniversaire={(date) => {
          setAjout(null);
          setAnniversaire({ date });
        }}
      />
      <FormulaireAnniversaire
        ouvert={!!anniversaire}
        onClose={() => setAnniversaire(null)}
        anniversaire={anniversaire?.fiche}
        date={anniversaire?.date}
        onEnregistre={gestion.recharger}
      />
      {gestion.modale}
    </div>
  );
}
