"use client";

import { useCallback, useState } from "react";
import DeleteConfirmationModal from "@/components/modals/delete-confirmation-modal";
import { toast } from "@/components/ui/use-toast";

interface Suppression<T> {
  titre: string;
  description: (element: T) => string;
  supprimer: (element: T) => Promise<unknown>;
  succes: string;
}

/**
 * Rechargement d'une liste et de ses statistiques, exécution d'actions avec
 * message, et suppression confirmée.
 */
export function useGestionListe<T>(suppression?: Suppression<T>) {
  const [version, setVersion] = useState(0);
  const [cible, setCible] = useState<T | null>(null);
  const recharger = useCallback(() => setVersion((v) => v + 1), []);

  const executer = useCallback(
    async (action: () => Promise<unknown>, succes?: string) => {
      try {
        await action();
        if (succes) toast({ title: succes });
        recharger();
        return true;
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Action impossible",
          description: error?.message || "Réessayez dans un instant.",
        });
        return false;
      }
    },
    [recharger],
  );

  const modale = suppression && (
    <DeleteConfirmationModal
      isOpen={cible !== null}
      onClose={() => setCible(null)}
      onConfirm={async () => {
        if (cible !== null) {
          await executer(() => suppression.supprimer(cible), suppression.succes);
        }
      }}
      title={suppression.titre}
      description={cible !== null ? suppression.description(cible) : ""}
    />
  );

  return { version, recharger, executer, demanderSuppression: setCible, modale };
}
