"use client";

import { useEffect, useState } from "react";
import { Cake, CalendarPlus, Loader2, Lock, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import {
  createEntreeCalendrier,
  updateEntreeCalendrier,
} from "@/actions/calendrier";
import { cn } from "@/lib/utils";
import type { EntreeCalendrier, VisibiliteEntree } from "@/types/user";

const versForm = (e?: EntreeCalendrier | null, date = "") => ({
  titre: e?.titre || "",
  description: e?.description || "",
  date: e?.date || date,
  heureDebut: e?.heureDebut?.slice(0, 5) || "",
  heureFin: e?.heureFin?.slice(0, 5) || "",
  lieu: e?.lieu || "",
  journeeEntiere: e?.journeeEntiere ?? false,
  visibilite: (e?.visibilite || "personnel") as VisibiliteEntree,
});

const VISIBILITES = [
  {
    cle: "personnel" as const,
    icone: Lock,
    label: "Personnel",
    texte: "Visible par vous seul",
  },
  {
    cle: "equipe" as const,
    icone: Users,
    label: "Équipe",
    texte: "Visible par toute l'administration",
  },
];

interface ModaleAjoutProps {
  ouvert: boolean;
  onClose: () => void;
  /** Entrée à modifier ; absente pour un ajout. */
  entree?: EntreeCalendrier | null;
  date: string;
  onEnregistre: () => void;
  /** Bascule vers le formulaire d'anniversaire, à la même date. */
  onAnniversaire: (date: string) => void;
}

export function ModaleAjout({
  ouvert,
  onClose,
  entree,
  date,
  onEnregistre,
  onAnniversaire,
}: ModaleAjoutProps) {
  const [form, setForm] = useState(() => versForm());
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (ouvert) setForm(versForm(entree, date));
  }, [ouvert, entree, date]);

  const modifier = (valeurs: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...valeurs }));

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.journeeEntiere &&
      form.heureDebut &&
      form.heureFin &&
      form.heureFin <= form.heureDebut
    ) {
      toast({
        variant: "destructive",
        title: "L'heure de fin doit suivre l'heure de début",
      });
      return;
    }
    const donnees = {
      ...form,
      titre: form.titre.trim(),
      description: form.description.trim(),
      lieu: form.lieu.trim(),
      heureDebut: form.journeeEntiere ? null : form.heureDebut || null,
      heureFin: form.journeeEntiere ? null : form.heureFin || null,
    };
    try {
      setEnvoi(true);
      if (entree) await updateEntreeCalendrier(entree.idEntree, donnees);
      else await createEntreeCalendrier(donnees);
      toast({ title: entree ? "Entrée mise à jour" : "Ajouté au calendrier" });
      onEnregistre();
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Enregistrement impossible",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {entree ? "Modifier l'entrée" : "Ajouter au calendrier"}
          </DialogTitle>
        </DialogHeader>

        {!entree && (
          <div className="grid grid-cols-2 gap-2">
            <div className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary bg-primary/10 px-3 text-sm font-medium text-primary">
              <CalendarPlus className="h-4 w-4" aria-hidden />
              Rendez-vous ou note
            </div>
            <button
              type="button"
              onClick={() => onAnniversaire(form.date)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Cake className="h-4 w-4" aria-hidden />
              Anniversaire
            </button>
          </div>
        )}

        <form onSubmit={enregistrer} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cal-titre">
              Titre <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cal-titre"
              required
              maxLength={255}
              value={form.titre}
              onChange={(e) => modifier({ titre: e.target.value })}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Qui peut le voir</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {VISIBILITES.map(({ cle, icone: Icone, label, texte }) => (
                <label
                  key={cle}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    form.visibilite === cle
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="visibilite"
                    className="sr-only"
                    checked={form.visibilite === cle}
                    onChange={() => modifier({ visibilite: cle })}
                  />
                  <Icone
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      form.visibilite === cle
                        ? "text-primary"
                        : "text-muted-foreground",
                    )}
                    aria-hidden
                  />
                  <span>
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {texte}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="cal-date">
              Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cal-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => modifier({ date: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border px-4 py-3">
            <Label htmlFor="cal-journee">Toute la journée</Label>
            <Switch
              id="cal-journee"
              checked={form.journeeEntiere}
              onCheckedChange={(v) => modifier({ journeeEntiere: v })}
            />
          </div>
          {!form.journeeEntiere && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="cal-debut">Début</Label>
                <Input
                  id="cal-debut"
                  type="time"
                  value={form.heureDebut}
                  onChange={(e) => modifier({ heureDebut: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cal-fin">Fin</Label>
                <Input
                  id="cal-fin"
                  type="time"
                  value={form.heureFin}
                  onChange={(e) => modifier({ heureFin: e.target.value })}
                />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cal-lieu">Lieu</Label>
            <Input
              id="cal-lieu"
              maxLength={255}
              value={form.lieu}
              onChange={(e) => modifier({ lieu: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cal-description">Description</Label>
            <Textarea
              id="cal-description"
              rows={3}
              value={form.description}
              onChange={(e) => modifier({ description: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={envoi}>
              {envoi && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              {entree ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
