"use client";

import { useEffect, useState } from "react";
import { Flame, Loader2 } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";
import {
  createAnniversaire,
  getGroupesAnniversaire,
  updateAnniversaire,
} from "@/actions/anniversaire";
import { TYPES_ANNIVERSAIRE } from "@/lib/anniversaires";
import { MOIS } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type {
  Anniversaire,
  GroupeAnniversaire,
  TypeAnniversaire,
} from "@/types/user";

const versForm = (a?: Anniversaire | null, date?: string) => ({
  nom: a?.nom || "",
  groupe: a?.groupe || "",
  type: (a?.type || "naissance") as TypeAnniversaire,
  typeAutre: a?.typeAutre || "",
  jour: String(a?.jour || Number(date?.slice(8, 10)) || ""),
  mois: String(a?.mois || Number(date?.slice(5, 7)) || ""),
  annee: a?.annee ? String(a.annee) : "",
  email: a?.email || "",
  note: a?.note || "",
  delaiRappelJours: String(a?.delaiRappelJours ?? 3),
  afficherPublic: a?.afficherPublic ?? true,
  actif: a?.actif ?? true,
});

interface FormulaireAnniversaireProps {
  ouvert: boolean;
  onClose: () => void;
  /** Fiche à modifier ; absente pour une création. */
  anniversaire?: Anniversaire | null;
  /** Jour préremplis (AAAA-MM-JJ), depuis le calendrier. */
  date?: string;
  onEnregistre: () => void;
}

export function FormulaireAnniversaire({
  ouvert,
  onClose,
  anniversaire,
  date,
  onEnregistre,
}: FormulaireAnniversaireProps) {
  const [form, setForm] = useState(() => versForm());
  const [groupes, setGroupes] = useState<GroupeAnniversaire[]>([]);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (ouvert) setForm(versForm(anniversaire, date));
  }, [ouvert, anniversaire, date]);

  useEffect(() => {
    if (!ouvert || groupes.length) return;
    getGroupesAnniversaire()
      .then(setGroupes)
      .catch(() =>
        toast({
          variant: "destructive",
          title: "Les groupes n'ont pas pu être chargés",
        }),
      );
  }, [ouvert, groupes.length]);

  const modifier = (valeurs: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...valeurs }));

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    // Le calendrier contient ce formulaire : l'envoi ne doit pas remonter.
    e.stopPropagation();
    if (!form.mois) {
      toast({ variant: "destructive", title: "Choisissez le mois" });
      return;
    }
    const donnees = {
      nom: form.nom.trim(),
      groupe: form.groupe || groupes[0]?.cle,
      type: form.type,
      typeAutre: form.type === "autre" ? form.typeAutre.trim() : null,
      jour: Number(form.jour),
      mois: Number(form.mois),
      annee: form.annee ? Number(form.annee) : null,
      email: form.email.trim() || null,
      note: form.note.trim() || null,
      delaiRappelJours: Number(form.delaiRappelJours) || 0,
      afficherPublic: form.afficherPublic,
      actif: form.actif,
    };
    try {
      setEnvoi(true);
      if (anniversaire) {
        await updateAnniversaire(anniversaire.idAnniversaire, donnees);
      } else {
        await createAnniversaire(donnees);
      }
      toast({
        title: anniversaire ? "Anniversaire mis à jour" : "Anniversaire ajouté",
        description: form.actif
          ? "Son intention est planifiée sur la Table de prière."
          : undefined,
      });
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
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {anniversaire ? "Modifier l'anniversaire" : "Ajouter un anniversaire"}
          </DialogTitle>
          <DialogDescription className="flex items-start gap-2 text-left">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            Une intention de prière est créée chaque année à cette date.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enregistrer} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="an-nom">
              Personne ou couple <span className="text-destructive">*</span>
            </Label>
            <Input
              id="an-nom"
              required
              maxLength={150}
              placeholder="Ex. Marie Mwali, ou Jean et Alice"
              value={form.nom}
              onChange={(e) => modifier({ nom: e.target.value })}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Type d&apos;anniversaire
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(TYPES_ANNIVERSAIRE).map(([cle, { label }]) => (
                <label
                  key={cle}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    form.type === cle
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="type-anniversaire"
                    className="sr-only"
                    checked={form.type === cle}
                    onChange={() => modifier({ type: cle as TypeAnniversaire })}
                  />
                  {label}
                </label>
              ))}
            </div>
            {form.type === "autre" && (
              <div className="mt-3 space-y-2">
                <Label htmlFor="an-autre">
                  Précisez <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="an-autre"
                  required
                  autoFocus
                  maxLength={100}
                  placeholder="Ex. Baptême, vœux religieux, fondation du groupe"
                  value={form.typeAutre}
                  onChange={(e) => modifier({ typeAutre: e.target.value })}
                />
              </div>
            )}
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="an-groupe">Groupe</Label>
            <Select
              value={form.groupe || groupes[0]?.cle || ""}
              onValueChange={(v) => modifier({ groupe: v })}
            >
              <SelectTrigger id="an-groupe" className="w-full">
                <SelectValue placeholder="Choisir un groupe" />
              </SelectTrigger>
              <SelectContent>
                {groupes.map((g) => (
                  <SelectItem key={g.cle} value={g.cle}>
                    {g.libelle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-3">
            <div className="space-y-2">
              <Label htmlFor="an-jour">
                Jour <span className="text-destructive">*</span>
              </Label>
              <Input
                id="an-jour"
                type="number"
                min={1}
                max={31}
                required
                value={form.jour}
                onChange={(e) => modifier({ jour: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="an-mois">
                Mois <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.mois}
                onValueChange={(v) => modifier({ mois: v })}
              >
                <SelectTrigger id="an-mois" className="w-full">
                  <SelectValue placeholder="Mois" />
                </SelectTrigger>
                <SelectContent>
                  {MOIS.map((m, i) => (
                    <SelectItem key={m} value={String(i + 1)}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="an-annee">Année</Label>
              <Input
                id="an-annee"
                type="number"
                min={1900}
                max={new Date().getFullYear()}
                placeholder="Facultatif"
                value={form.annee}
                onChange={(e) => modifier({ annee: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="an-email">Email</Label>
              <Input
                id="an-email"
                type="email"
                placeholder="Facultatif"
                value={form.email}
                onChange={(e) => modifier({ email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="an-rappel">Rappel à l&apos;équipe</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="an-rappel"
                  type="number"
                  min={0}
                  max={60}
                  className="w-20"
                  value={form.delaiRappelJours}
                  onChange={(e) =>
                    modifier({ delaiRappelJours: e.target.value })
                  }
                />
                <span className="text-sm text-muted-foreground">
                  jours avant
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="an-note">Note interne</Label>
            <Input
              id="an-note"
              maxLength={255}
              placeholder="Facultatif"
              value={form.note}
              onChange={(e) => modifier({ note: e.target.value })}
            />
          </div>

          <div className="divide-y rounded-xl border">
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <Label htmlFor="an-public">Afficher le nom sur le site</Label>
                <p className="mt-1 text-sm text-muted-foreground">
                  Sinon, l&apos;intention reste confidentielle et aucun message
                  n&apos;est envoyé aux abonnés.
                </p>
              </div>
              <Switch
                id="an-public"
                checked={form.afficherPublic}
                onCheckedChange={(v) => modifier({ afficherPublic: v })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <Label htmlFor="an-actif">Fiche active</Label>
                <p className="mt-1 text-sm text-muted-foreground">
                  Une fiche inactive ne crée ni rappel ni intention.
                </p>
              </div>
              <Switch
                id="an-actif"
                checked={form.actif}
                onCheckedChange={(v) => modifier({ actif: v })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={envoi}>
              {envoi && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              {anniversaire ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
