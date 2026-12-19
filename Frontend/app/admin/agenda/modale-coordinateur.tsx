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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { getParametreAgenda, updateParametreAgenda } from "@/actions/agenda";
import type { ParametreAgenda } from "@/types/user";

/** Personne qui reçoit les rendez-vous et message affiché au public. */
export function ModaleCoordinateur({
  ouvert,
  onClose,
}: {
  ouvert: boolean;
  onClose: () => void;
}) {
  const [param, setParam] = useState<ParametreAgenda | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!ouvert) return;
    getParametreAgenda()
      .then(setParam)
      .catch(() => {
        toast({
          variant: "destructive",
          title: "Les informations n'ont pas pu être chargées",
        });
        onClose();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!param) return;
    try {
      setEnvoi(true);
      await updateParametreAgenda({
        coordinateurNom: param.coordinateurNom.trim(),
        coordinateurFonction: param.coordinateurFonction,
        message: param.message,
      });
      toast({ title: "Coordinateur mis à jour" });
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Coordinateur</DialogTitle>
          <DialogDescription>
            Son nom figure dans les emails, le message sur la page de
            réservation.
          </DialogDescription>
        </DialogHeader>
        {!param ? (
          <div className="flex justify-center py-10">
            <Loader2
              className="h-6 w-6 animate-spin text-primary"
              aria-label="Chargement"
            />
          </div>
        ) : (
          <form onSubmit={enregistrer} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="co-nom">Nom</Label>
                <Input
                  id="co-nom"
                  required
                  value={param.coordinateurNom}
                  onChange={(e) =>
                    setParam({ ...param, coordinateurNom: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="co-fonction">Fonction</Label>
                <Input
                  id="co-fonction"
                  value={param.coordinateurFonction || ""}
                  onChange={(e) =>
                    setParam({ ...param, coordinateurFonction: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="co-message">Message de la page publique</Label>
              <Textarea
                id="co-message"
                rows={4}
                value={param.message || ""}
                onChange={(e) => setParam({ ...param, message: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
