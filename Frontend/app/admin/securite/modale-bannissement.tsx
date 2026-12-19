"use client";

import { useEffect, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { bannir } from "@/actions/securite";
import { ChoixElement } from "@/components/admin/choix-element";
import { PAYS } from "@/lib/pays";
import { cn } from "@/lib/utils";
import type { TypeBannissement } from "@/types/admin";

export interface CibleBannissement {
  type: TypeBannissement;
  valeur: string;
}

const TYPES: { cle: TypeBannissement; label: string; texte: string }[] = [
  {
    cle: "ip",
    label: "Adresse IP",
    texte: "Bloque un appareil ou un réseau précis.",
  },
  {
    cle: "compte",
    label: "Compte",
    texte: "L'utilisateur est déconnecté et ne peut plus se connecter.",
  },
  {
    cle: "pays",
    label: "Pays",
    texte: "Bloque tous les visiteurs de ce pays. À réserver aux attaques.",
  },
];

const DUREES = [
  ["60", "1 heure"],
  ["1440", "1 jour"],
  ["10080", "7 jours"],
  ["43200", "30 jours"],
  ["0", "Sans limite"],
];

interface ModaleBannissementProps {
  cible: CibleBannissement | null;
  onClose: () => void;
  onEnregistre: () => void;
}

export function ModaleBannissement({
  cible,
  onClose,
  onEnregistre,
}: ModaleBannissementProps) {
  const [type, setType] = useState<TypeBannissement>("ip");
  const [valeur, setValeur] = useState("");
  const [compte, setCompte] = useState("");
  const [motif, setMotif] = useState("");
  const [duree, setDuree] = useState("1440");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!cible) return;
    setType(cible.type);
    setValeur(cible.valeur);
    setCompte("");
    setMotif("");
    setDuree("1440");
  }, [cible]);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valeur.trim()) {
      toast({ variant: "destructive", title: "Choisissez qui bloquer" });
      return;
    }
    try {
      setEnvoi(true);
      await bannir({
        type,
        valeur: valeur.trim(),
        motif: motif.trim() || undefined,
        dureeMinutes: Number(duree),
      });
      toast({ title: "Accès bloqué" });
      onEnregistre();
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Blocage impossible",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <Dialog open={!!cible} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bloquer un accès</DialogTitle>
          <DialogDescription>
            {TYPES.find((t) => t.cle === type)?.texte}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enregistrer} className="space-y-5">
          <div
            role="radiogroup"
            aria-label="Type de blocage"
            className="grid grid-cols-3 gap-2"
          >
            {TYPES.map((t) => (
              <label
                key={t.cle}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 text-center text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  type === t.cle
                    ? "border-primary bg-primary/10 font-medium text-primary"
                    : "hover:bg-muted",
                )}
              >
                <input
                  type="radio"
                  name="type-blocage"
                  className="sr-only"
                  checked={type === t.cle}
                  onChange={() => {
                    setType(t.cle);
                    setValeur("");
                    setCompte("");
                  }}
                />
                {t.label}
              </label>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ban-valeur">
              {TYPES.find((t) => t.cle === type)?.label}
            </Label>
            {type === "ip" && (
              <Input
                id="ban-valeur"
                required
                placeholder="Ex. 197.157.2.10"
                value={valeur}
                onChange={(e) => setValeur(e.target.value)}
              />
            )}
            {type === "pays" && (
              <Select value={valeur} onValueChange={setValeur}>
                <SelectTrigger id="ban-valeur" className="w-full">
                  <SelectValue placeholder="Choisir un pays" />
                </SelectTrigger>
                <SelectContent>
                  {PAYS.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {type === "compte" && (
              <ChoixElement
                id="ban-valeur"
                ressource="utilisateurs"
                lire={(u) => ({
                  id: u.idUtilisateur,
                  titre: u.nomComplet,
                  detail: u.email,
                })}
                libelle={compte || "Choisir un utilisateur"}
                onChoisir={(u) => {
                  setValeur(String(u.id));
                  setCompte(u.titre);
                }}
              />
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ban-duree">Durée</Label>
            <Select value={duree} onValueChange={setDuree}>
              <SelectTrigger id="ban-duree" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DUREES.map(([v, label]) => (
                  <SelectItem key={v} value={v}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ban-motif">Motif (facultatif)</Label>
            <Input
              id="ban-motif"
              maxLength={255}
              placeholder="Visible par l'équipe seulement"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" variant="destructive" disabled={envoi}>
              {envoi && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              Bloquer l&apos;accès
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
