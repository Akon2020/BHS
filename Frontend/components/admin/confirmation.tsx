"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Demande {
  titre: string;
  texte: string;
  /** Libellé du bouton, qui nomme l'action. */
  action: string;
}

/** `confirmer()` renvoie `true` si l'utilisateur valide l'action. */
export function useConfirmation() {
  const [demande, setDemande] = useState<Demande | null>(null);
  const reponse = useRef<(ok: boolean) => void>(() => {});

  const confirmer = useCallback((d: Demande) => {
    setDemande(d);
    return new Promise<boolean>((resolve) => {
      reponse.current = resolve;
    });
  }, []);

  const repondre = (ok: boolean) => {
    reponse.current(ok);
    setDemande(null);
  };

  const dialogue = (
    <AlertDialog open={!!demande} onOpenChange={(o) => !o && repondre(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{demande?.titre}</AlertDialogTitle>
          <AlertDialogDescription>{demande?.texte}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={() => repondre(true)}>
            {demande?.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirmer, dialogue };
}
