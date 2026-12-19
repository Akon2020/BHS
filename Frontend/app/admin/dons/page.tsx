"use client";

import { useState } from "react";
import { CheckCircle2, Eye, HandHeart, Trash2, Undo2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteDon, updateDonStatut } from "@/actions/don";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { Don } from "@/types/user";

const MOYENS: Record<string, string> = {
  mobile: "Mobile Money",
  virement: "Virement",
  carte: "Carte",
};

export default function DonsPage() {
  const [ouvert, setOuvert] = useState<Don | null>(null);
  const liste = useGestionListe<Don>({
    titre: "Supprimer ce don ?",
    description: (d) =>
      `La déclaration de ${d.nom} sera définitivement supprimée.`,
    supprimer: (d) => deleteDon(d.idDon),
    succes: "Don supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Dons"
        description="Dons déclarés sur le site. Confirmez-les une fois l'argent reçu."
      >
        <BoutonExport rapport="dons" />
      </EnTetePage>
      <CartesStats section="dons" version={liste.version} />
      <ListeAdmin<Don>
        ressource="dons"
        version={liste.version}
        cleLigne={(d) => d.idDon}
        placeholder="Donateur, email ou message…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "annonce", label: "Annoncés" },
              { valeur: "confirme", label: "Confirmés" },
            ],
          },
          {
            cle: "moyen",
            tous: "Tous les moyens",
            options: Object.entries(MOYENS).map(([valeur, label]) => ({
              valeur,
              label,
            })),
          },
        ]}
        colonnes={[
          {
            titre: "Donateur",
            rendu: (d) => (
              <div className="min-w-0">
                <p className="font-medium">{d.nom}</p>
                <p className="break-all text-sm text-muted-foreground">
                  {d.email}
                </p>
              </div>
            ),
          },
          {
            titre: "Montant",
            rendu: (d) => (
              <span className="whitespace-nowrap font-medium tabular-nums">
                {d.montant
                  ? `${Number(d.montant).toLocaleString("fr-FR")} ${d.devise}`
                  : "Non précisé"}
              </span>
            ),
          },
          { titre: "Moyen", rendu: (d) => MOYENS[d.moyen] || d.moyen },
          { titre: "Statut", rendu: (d) => <BadgeStatut statut={d.statut} /> },
          { titre: "Date", rendu: (d) => formatDateCourte(d.createdAt) },
        ]}
        actions={(d) => (
          <>
            {d.message && (
              <BoutonIcone
                label="Lire le message"
                icone={Eye}
                onClick={() => setOuvert(d)}
              />
            )}
            <BoutonIcone
              label={
                d.statut === "confirme"
                  ? "Annuler la confirmation"
                  : "Confirmer la réception"
              }
              icone={d.statut === "confirme" ? Undo2 : CheckCircle2}
              onClick={() =>
                liste.executer(
                  () =>
                    updateDonStatut(
                      d.idDon,
                      d.statut === "confirme" ? "annonce" : "confirme",
                    ),
                  d.statut === "confirme"
                    ? "Confirmation annulée"
                    : "Don confirmé",
                )
              }
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(d)}
            />
          </>
        )}
        vide={{
          icone: HandHeart,
          titre: "Aucun don déclaré",
          texte: "Les dons annoncés sur la page Don apparaîtront ici.",
        }}
      />
      <Dialog open={!!ouvert} onOpenChange={(o) => !o && setOuvert(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Message de {ouvert?.nom}</DialogTitle>
            <DialogDescription>{ouvert?.email}</DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed">
            {ouvert?.message}
          </p>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
