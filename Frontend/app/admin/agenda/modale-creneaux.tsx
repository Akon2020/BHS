"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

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
import { toast } from "@/components/ui/use-toast";
import { genererCreneaux } from "@/actions/agenda";
import { ajouterJours, aujourdhuiBukavu, depuisIso } from "@/lib/dates";
import { cn } from "@/lib/utils";

// Semaine commençant le lundi, avec la numérotation de l'API (dimanche = 0).
const JOURS = [
  [1, "Lun"],
  [2, "Mar"],
  [3, "Mer"],
  [4, "Jeu"],
  [5, "Ven"],
  [6, "Sam"],
  [0, "Dim"],
] as const;

const initial = (date: string) => ({
  du: date,
  au: date,
  jours: [depuisIso(date).getDay()] as number[],
  heureDebut: "15:00",
  heureFin: "17:00",
  duree: "30",
  pause: "0",
  capacite: "1",
  lieu: "",
});

const minutes = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};

interface ModaleCreneauxProps {
  ouvert: boolean;
  /** Jour proposé (AAAA-MM-JJ) ; demain par défaut. */
  date?: string;
  onClose: () => void;
  onEnregistre: () => void;
}

export function ModaleCreneaux({
  ouvert,
  date,
  onClose,
  onEnregistre,
}: ModaleCreneauxProps) {
  const aujourdhui = aujourdhuiBukavu();
  const [form, setForm] = useState(() => initial(aujourdhui));
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (ouvert) setForm(initial(date || ajouterJours(aujourdhuiBukavu(), 1)));
  }, [ouvert, date]);

  const modifier = (valeurs: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...valeurs }));

  // Aperçu du nombre de créneaux, avec la règle appliquée par l'API.
  const nombre = useMemo(() => {
    const duree = Number(form.duree);
    const pas = duree + (Number(form.pause) || 0);
    const plage = minutes(form.heureFin) - minutes(form.heureDebut);
    if (!form.du || !form.au || !(duree >= 5) || !(plage >= duree)) return 0;
    const parJour = Math.floor((plage - duree) / pas) + 1;
    let jours = 0;
    let jour = form.du;
    for (let i = 0; jour <= form.au && i < 200; i += 1) {
      if (form.jours.includes(depuisIso(jour).getDay())) jours += 1;
      jour = ajouterJours(jour, 1);
    }
    return jours * parJour;
  }, [form]);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setEnvoi(true);
      const message = await genererCreneaux({
        ...form,
        duree: Number(form.duree),
        pause: Number(form.pause) || 0,
        capacite: Number(form.capacite) || 1,
        lieu: form.lieu.trim() || undefined,
      });
      toast({ title: message });
      onEnregistre();
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Création impossible",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  const champ = (
    cle: "heureDebut" | "heureFin" | "duree" | "pause" | "capacite",
    label: string,
    type: "time" | "number",
    min?: number,
  ) => (
    <div className="space-y-2">
      <Label htmlFor={`sr-${cle}`}>{label}</Label>
      <Input
        id={`sr-${cle}`}
        type={type}
        min={min}
        required
        value={form[cle]}
        onChange={(e) => modifier({ [cle]: e.target.value })}
      />
    </div>
  );

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ouvrir des créneaux</DialogTitle>
          <DialogDescription>
            Pour un seul jour, laissez la même date de début et de fin. Les
            créneaux déjà ouverts ne sont pas doublés.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enregistrer} className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="sr-du">Du</Label>
              <Input
                id="sr-du"
                type="date"
                required
                min={aujourdhui}
                value={form.du}
                onChange={(e) => {
                  const du = e.target.value;
                  const unJour = form.du === form.au;
                  modifier({
                    du,
                    au: unJour || form.au < du ? du : form.au,
                    ...(unJour &&
                      du && { jours: [depuisIso(du).getDay()] }),
                  });
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sr-au">Au</Label>
              <Input
                id="sr-au"
                type="date"
                required
                min={form.du || aujourdhui}
                max={form.du ? ajouterJours(form.du, 184) : undefined}
                value={form.au}
                onChange={(e) => modifier({ au: e.target.value })}
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Jours de la semaine
            </legend>
            <div className="grid grid-cols-7 gap-1.5">
              {JOURS.map(([jour, label]) => {
                const actif = form.jours.includes(jour);
                return (
                  <button
                    key={jour}
                    type="button"
                    aria-pressed={actif}
                    onClick={() =>
                      modifier({
                        jours: actif
                          ? form.jours.filter((j) => j !== jour)
                          : [...form.jours, jour],
                      })
                    }
                    className={cn(
                      "min-h-11 rounded-xl border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      actif
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            {champ("heureDebut", "De", "time")}
            {champ("heureFin", "À", "time")}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {champ("duree", "Durée (min)", "number", 5)}
            {champ("pause", "Pause (min)", "number", 0)}
            {champ("capacite", "Places", "number", 1)}
          </div>
          <div className="space-y-2">
            <Label htmlFor="sr-lieu">Lieu</Label>
            <Input
              id="sr-lieu"
              maxLength={150}
              placeholder="Facultatif, affiché lors de la réservation"
              value={form.lieu}
              onChange={(e) => modifier({ lieu: e.target.value })}
            />
          </div>

          <p
            className="rounded-xl bg-muted/60 px-4 py-3 text-sm"
            aria-live="polite"
          >
            {nombre > 500
              ? `${nombre} créneaux : le maximum est de 500, réduisez la période.`
              : nombre
                ? `${nombre} créneau${nombre > 1 ? "x" : ""} au total.`
                : "Aucun créneau avec ces réglages."}
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={envoi || !nombre || nombre > 500}
            >
              {envoi && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              Ouvrir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
