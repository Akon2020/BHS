"use client";

import Link from "next/link";
import { CalendarDays, Eye, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteEvent } from "@/actions/event";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { Evenement } from "@/types/user";

export default function EventsAdminPage() {
  const liste = useGestionListe<Evenement>({
    titre: "Supprimer cet événement ?",
    description: (e) =>
      `« ${e.titre} » et ses inscriptions seront définitivement supprimés.`,
    supprimer: (e) => deleteEvent(e.idEvenement),
    succes: "Événement supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Événements"
        description="Retraites, rencontres et célébrations, avec leurs inscriptions."
      >
        <BoutonExport rapport="evenements" />
        <Button asChild>
          <Link href="/admin/events/new">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Nouvel événement
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="evenements" version={liste.version} />
      <ListeAdmin<Evenement>
        ressource="evenements"
        version={liste.version}
        cleLigne={(e) => e.idEvenement}
        placeholder="Titre, lieu ou description…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "publie", label: "Publiés" },
              { valeur: "brouillon", label: "Brouillons" },
              { valeur: "termine", label: "Terminés" },
              { valeur: "annule", label: "Annulés" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Événement",
            className: "w-2/5",
            rendu: (e) => (
              <Link
                href={`/admin/events/view/${e.idEvenement}`}
                className="font-medium hover:text-primary hover:underline"
              >
                {e.titre}
              </Link>
            ),
          },
          {
            titre: "Date",
            rendu: (e) => (
              <>
                <span className="block whitespace-nowrap">
                  {formatDateCourte(e.dateEvenement)}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {[e.heureDebut, e.heureFin]
                    .filter(Boolean)
                    .map((h) => h.slice(0, 5))
                    .join(" à ")}
                </span>
              </>
            ),
          },
          { titre: "Lieu", rendu: (e) => e.lieu },
          { titre: "Statut", rendu: (e) => <BadgeStatut statut={e.statut} /> },
          {
            titre: "Inscrits",
            rendu: (e) => (
              <span className="tabular-nums">
                {e.nombreInscrits}
                {e.nombrePlaces ? ` / ${e.nombrePlaces}` : ""}
              </span>
            ),
          },
        ]}
        actions={(e) => (
          <>
            <BoutonIcone
              label="Voir"
              icone={Eye}
              href={`/admin/events/view/${e.idEvenement}`}
            />
            <BoutonIcone
              label="Modifier"
              icone={Pencil}
              href={`/admin/events/edit/${e.idEvenement}`}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(e)}
            />
          </>
        )}
        vide={{
          icone: CalendarDays,
          titre: "Aucun événement",
          texte: "Créez le premier événement de la communauté.",
        }}
      />
      {liste.modale}
    </div>
  );
}
