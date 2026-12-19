"use client";

import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { depuisIso } from "@/lib/dates";
import { formatDateLongue } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { CreneauRdv } from "@/types/user";

interface ChoixCreneauProps {
  creneaux: CreneauRdv[];
  valeur: string;
  onChoisir: (id: string) => void;
}

/** Choix en deux temps : le jour, puis l'heure. */
export function ChoixCreneau({
  creneaux,
  valeur,
  onChoisir,
}: ChoixCreneauProps) {
  const jours = useMemo(
    () => [...new Set(creneaux.map((c) => c.date))],
    [creneaux],
  );
  const [jourChoisi, setJour] = useState<string | null>(null);
  const jour = jourChoisi && jours.includes(jourChoisi) ? jourChoisi : jours[0];
  const duJour = creneaux.filter((c) => c.date === jour);

  return (
    <div className="space-y-5">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">Jour</legend>
        <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
          {jours.map((d) => {
            const date = depuisIso(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === jour}
                aria-label={formatDateLongue(d)}
                onClick={() => {
                  setJour(d);
                  onChoisir("");
                }}
                className={cn(
                  "flex min-h-20 w-16 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  d === jour
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-primary/50",
                )}
              >
                <span className="text-xs">
                  {date.toLocaleDateString("fr-FR", { weekday: "short" })}
                </span>
                <span className="font-serif text-2xl font-bold leading-tight tabular-nums">
                  {date.getDate()}
                </span>
                <span className="text-xs">
                  {date.toLocaleDateString("fr-FR", { month: "short" })}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Heure</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {duJour.map((c) => {
            const id = String(c.idCreneau);
            return (
              <label
                key={id}
                className={cn(
                  "flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  valeur === id
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:border-primary/50",
                )}
              >
                <input
                  type="radio"
                  name="creneau"
                  className="sr-only"
                  checked={valeur === id}
                  onChange={() => onChoisir(id)}
                />
                <span className="text-sm font-medium tabular-nums">
                  {c.heureDebut.slice(0, 5)} à {c.heureFin.slice(0, 5)}
                </span>
                {c.capacite > 1 && !!c.reste && (
                  <span className="text-xs text-muted-foreground">
                    {c.reste} place{c.reste > 1 ? "s" : ""}
                  </span>
                )}
                {c.lieu && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                    {c.lieu}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
