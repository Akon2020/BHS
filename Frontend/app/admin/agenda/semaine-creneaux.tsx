"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  getCreneaux,
  supprimerCreneaux,
  updateCreneau,
} from "@/actions/agenda";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { useConfirmation } from "@/components/admin/confirmation";
import { EtatVide } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { toast } from "@/components/ui/use-toast";
import { ajouterJours, aujourdhuiBukavu, depuisIso, lundiDe } from "@/lib/dates";
import { formatDateLongue } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { CreneauRdv } from "@/types/user";

const OCCUPE = ["en_attente", "approuve", "reprogramme"];
const reservations = (c: CreneauRdv) =>
  (c.rendezVous || []).filter((r) => OCCUPE.includes(r.statut));

function Creneau({ c, onOuvrir }: { c: CreneauRdv; onOuvrir: () => void }) {
  const pris = reservations(c);
  return (
    <button
      type="button"
      onClick={onOuvrir}
      className={cn(
        "w-full rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        !c.actif
          ? "border-dashed bg-muted/40 text-muted-foreground"
          : pris.length
            ? "border-transparent bg-primary/10 text-primary hover:bg-primary/15"
            : "bg-background hover:border-primary/50",
      )}
    >
      <span className="block font-medium tabular-nums">
        {c.heureDebut.slice(0, 5)} à {c.heureFin.slice(0, 5)}
      </span>
      <span className="block truncate text-xs">
        {pris.length
          ? pris.map((r) => r.nom).join(", ")
          : c.actif
            ? c.capacite > 1
              ? `Libre, ${c.capacite} places`
              : "Libre"
            : "Fermé"}
      </span>
    </button>
  );
}

interface SemaineCreneauxProps {
  version: number;
  onChange: () => void;
  onAjouter: (date: string) => void;
}

/** Créneaux de la semaine, en colonnes sur grand écran et en liste ailleurs. */
export function SemaineCreneaux({
  version,
  onChange,
  onAjouter,
}: SemaineCreneauxProps) {
  const aujourdhui = aujourdhuiBukavu();
  const [lundi, setLundi] = useState(() => lundiDe(aujourdhui));
  const [creneaux, setCreneaux] = useState<CreneauRdv[] | null>(null);
  const [choisi, setChoisi] = useState<CreneauRdv | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const { confirmer, dialogue } = useConfirmation();
  const { executer } = useGestionListe();
  const dimanche = ajouterJours(lundi, 6);

  const charger = useCallback(async () => {
    try {
      const { creneaux: liste } = await getCreneaux(lundi, dimanche);
      setCreneaux(liste);
    } catch (error: any) {
      setCreneaux((c) => c || []);
      toast({ variant: "destructive", title: error.message });
    }
  }, [lundi, dimanche]);

  useEffect(() => {
    charger();
  }, [charger, version]);

  const changer = (semaines: number) => {
    setCreneaux(null);
    setLundi((l) => ajouterJours(l, 7 * semaines));
  };

  const libres = (creneaux || []).filter((c) => !reservations(c).length);

  const supprimer = async (liste: CreneauRdv[], texte: string) => {
    const ok = await confirmer({
      titre:
        liste.length > 1
          ? `Supprimer ${liste.length} créneaux ?`
          : "Supprimer ce créneau ?",
      texte,
      action: "Supprimer",
    });
    if (!ok) return;
    await executer(async () => {
      toast({ title: await supprimerCreneaux(liste.map((c) => c.idCreneau)) });
      onChange();
    });
    setChoisi(null);
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!choisi) return;
    setEnvoi(true);
    const ok = await executer(
      () =>
        updateCreneau(choisi.idCreneau, {
          heureDebut: choisi.heureDebut,
          heureFin: choisi.heureFin,
          capacite: choisi.capacite,
          lieu: choisi.lieu,
          actif: choisi.actif,
        }).then(onChange),
      "Créneau mis à jour",
    );
    setEnvoi(false);
    if (ok) setChoisi(null);
  };

  const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i));
  const titre = `${depuisIso(lundi).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  })} au ${depuisIso(dimanche).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="bg-card"
            onClick={() => changer(-1)}
            aria-label="Semaine précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="bg-card"
            onClick={() => changer(1)}
            aria-label="Semaine suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="px-2 font-semibold sm:px-3" aria-live="polite">
            {titre}
          </h2>
        </div>
        <div className="flex gap-1">
          {lundi !== lundiDe(aujourdhui) && (
            <Button
              variant="ghost"
              onClick={() => {
                setCreneaux(null);
                setLundi(lundiDe(aujourdhui));
              }}
            >
              Cette semaine
            </Button>
          )}
          {libres.length > 0 && (
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() =>
                supprimer(
                  libres,
                  "Tous les créneaux libres de cette semaine seront supprimés. Les créneaux réservés restent en place.",
                )
              }
            >
              <Trash2 className="mr-2 h-4 w-4" aria-hidden />
              Vider les libres
            </Button>
          )}
        </div>
      </div>

      {!creneaux ? (
        <div className="flex justify-center rounded-2xl border bg-card py-20">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-label="Chargement"
          />
        </div>
      ) : !creneaux.length ? (
        <EtatVide
          icone={CalendarX2}
          titre="Aucun créneau cette semaine"
          texte="Ouvrez une série de créneaux, par exemple chaque mardi de 15h à 17h."
        >
          <Button
            onClick={() => onAjouter(lundi > aujourdhui ? lundi : aujourdhui)}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Ouvrir des créneaux
          </Button>
        </EtatVide>
      ) : (
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:grid-cols-7 lg:divide-x">
          {jours.map((jour) => {
            const duJour = creneaux.filter((c) => c.date === jour);
            const d = depuisIso(jour);
            return (
              <section
                key={jour}
                className={cn(
                  "flex min-w-0 flex-col gap-2 border-b p-3 last:border-b-0 lg:min-h-72 lg:border-b-0",
                  jour < aujourdhui && "bg-muted/30",
                  !duJour.length && "max-lg:hidden",
                )}
              >
                <div className="flex items-center justify-between">
                  <h3
                    className={cn(
                      "text-sm font-medium first-letter:uppercase",
                      jour === aujourdhui && "text-primary",
                    )}
                  >
                    {d.toLocaleDateString("fr-FR", {
                      weekday: "short",
                      day: "numeric",
                    })}
                  </h3>
                  {jour >= aujourdhui && (
                    <button
                      type="button"
                      onClick={() => onAjouter(jour)}
                      aria-label={`Ouvrir des créneaux le ${formatDateLongue(jour)}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {duJour.map((c) => (
                    <Creneau
                      key={c.idCreneau}
                      c={c}
                      onOuvrir={() => setChoisi(c)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={!!choisi} onOpenChange={(o) => !o && setChoisi(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="first-letter:uppercase">
              {choisi && formatDateLongue(choisi.date)}
            </DialogTitle>
            <DialogDescription>
              Modifier un créneau ne change pas l&apos;heure des rendez-vous déjà
              pris.
            </DialogDescription>
          </DialogHeader>
          {choisi && (
            <form onSubmit={enregistrer} className="space-y-4">
              {!!choisi.rendezVous?.length && (
                <ul className="divide-y rounded-xl border">
                  {choisi.rendezVous.map((r) => (
                    <li
                      key={r.idRendezVous}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <span className="min-w-0 truncate font-medium">
                        {r.nom}
                      </span>
                      <BadgeStatut statut={r.statut} />
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="cr-debut">Début</Label>
                  <Input
                    id="cr-debut"
                    type="time"
                    required
                    value={choisi.heureDebut.slice(0, 5)}
                    onChange={(e) =>
                      setChoisi({ ...choisi, heureDebut: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cr-fin">Fin</Label>
                  <Input
                    id="cr-fin"
                    type="time"
                    required
                    value={choisi.heureFin.slice(0, 5)}
                    onChange={(e) =>
                      setChoisi({ ...choisi, heureFin: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cr-places">Places</Label>
                  <Input
                    id="cr-places"
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={choisi.capacite || ""}
                    onChange={(e) =>
                      setChoisi({ ...choisi, capacite: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="cr-lieu"
                  className="flex items-center gap-1.5"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  Lieu
                </Label>
                <Input
                  id="cr-lieu"
                  maxLength={150}
                  placeholder="Facultatif"
                  value={choisi.lieu || ""}
                  onChange={(e) =>
                    setChoisi({ ...choisi, lieu: e.target.value })
                  }
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border px-4 py-3">
                <Label htmlFor="cr-actif">Ouvert aux réservations</Label>
                <Switch
                  id="cr-actif"
                  checked={choisi.actif}
                  onCheckedChange={(v) => setChoisi({ ...choisi, actif: v })}
                />
              </div>
              <DialogFooter className="gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={reservations(choisi).length > 0}
                  onClick={() =>
                    supprimer(
                      [choisi],
                      "Il ne sera plus proposé sur la page de réservation.",
                    )
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                  Supprimer
                </Button>
                <Button type="submit" disabled={envoi}>
                  Enregistrer
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      {dialogue}
    </div>
  );
}
