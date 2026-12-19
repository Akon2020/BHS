"use client";

import { useEffect, useMemo, useState } from "react";
import { Folder, HardDrive, Loader2 } from "lucide-react";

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
import { getDossiers } from "@/actions/disque";
import { cn } from "@/lib/utils";

interface ModaleNomProps {
  /** Absent : la fenêtre est fermée. */
  demande: { titre: string; nom: string; bouton: string } | null;
  onClose: () => void;
  /** Renvoie `true` si le nom a été accepté. */
  onValider: (nom: string) => Promise<boolean>;
}

/** Saisie d'un nom : nouveau dossier ou renommage. */
export function ModaleNom({ demande, onClose, onValider }: ModaleNomProps) {
  const [nom, setNom] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (demande) setNom(demande.nom);
  }, [demande]);

  return (
    <Dialog open={!!demande} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{demande?.titre}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setEnvoi(true);
            const ok = await onValider(nom.trim());
            setEnvoi(false);
            if (ok) onClose();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="dq-nom">Nom</Label>
            <Input
              id="dq-nom"
              required
              autoFocus
              maxLength={150}
              value={nom}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setNom(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={envoi || !nom.trim()}>
              {demande?.bouton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Noeud = Awaited<ReturnType<typeof getDossiers>>[number];

interface ModaleDeplacerProps {
  ouvert: boolean;
  nombre: number;
  /** Dossiers déplacés : ni eux ni leur contenu ne sont proposés. */
  exclus: number[];
  onClose: () => void;
  onDeplacer: (destination: number | null) => Promise<boolean>;
}

/** Choix du dossier de destination. */
export function ModaleDeplacer({
  ouvert,
  nombre,
  exclus,
  onClose,
  onDeplacer,
}: ModaleDeplacerProps) {
  const [dossiers, setDossiers] = useState<Noeud[] | null>(null);
  const [choix, setChoix] = useState<number | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!ouvert) return;
    setDossiers(null);
    setChoix(null);
    getDossiers()
      .then(setDossiers)
      .catch((error) => {
        toast({ variant: "destructive", title: error.message });
        setDossiers([]);
      });
  }, [ouvert]);

  // Liste à plat, dans l'ordre de l'arborescence.
  const lignes = useMemo(() => {
    const resultat: { dossier: Noeud; niveau: number }[] = [];
    const parcourir = (parent: number | null, niveau: number) => {
      (dossiers || [])
        .filter((d) => d.idParent === parent && !exclus.includes(d.idDossier))
        .forEach((dossier) => {
          resultat.push({ dossier, niveau });
          parcourir(dossier.idDossier, niveau + 1);
        });
    };
    parcourir(null, 0);
    return resultat;
  }, [dossiers, exclus]);

  const ligne = (
    id: number | null,
    nom: string,
    niveau: number,
    Icone: typeof Folder,
  ) => (
    <label
      key={id ?? "racine"}
      style={{ paddingLeft: `${0.75 + niveau * 1.25}rem` }}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg pr-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        choix === id
          ? "bg-primary/10 font-medium text-primary"
          : "hover:bg-muted",
      )}
    >
      <input
        type="radio"
        name="destination"
        className="sr-only"
        checked={choix === id}
        onChange={() => setChoix(id)}
      />
      <Icone className="h-4 w-4 shrink-0" aria-hidden />
      <span className="truncate">{nom}</span>
    </label>
  );

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Déplacer {nombre} élément{nombre > 1 ? "s" : ""}
          </DialogTitle>
          <DialogDescription>Choisissez la destination.</DialogDescription>
        </DialogHeader>
        <div className="max-h-[50dvh] overflow-y-auto rounded-xl border p-1">
          {!dossiers ? (
            <div className="flex justify-center py-10">
              <Loader2
                className="h-5 w-5 animate-spin text-primary"
                aria-label="Chargement"
              />
            </div>
          ) : (
            <>
              {ligne(null, "Mon disque", 0, HardDrive)}
              {lignes.map(({ dossier, niveau }) =>
                ligne(dossier.idDossier, dossier.nom, niveau + 1, Folder),
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            disabled={envoi || !dossiers}
            onClick={async () => {
              setEnvoi(true);
              const ok = await onDeplacer(choix);
              setEnvoi(false);
              if (ok) onClose();
            }}
          >
            Déplacer ici
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
