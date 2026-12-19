"use client";

import { useState } from "react";
import { Eye, IdCard, Printer, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteIdentity } from "@/actions/identity";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ExportIdentites } from "@/components/admin/export-identites";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { FicheIdentite } from "@/types/user";

const nomComplet = (f: FicheIdentite) =>
  [f.nom, f.postnom, f.prenom].filter(Boolean).join(" ");

export default function IdentityAdminPage() {
  const [impression, setImpression] = useState(false);
  const liste = useGestionListe<FicheIdentite>({
    titre: "Supprimer cette fiche ?",
    description: (f) =>
      `La fiche d'identité de ${nomComplet(f)} sera définitivement supprimée.`,
    supprimer: (f) => deleteIdentity(f.idFicheIdentite),
    succes: "Fiche supprimée",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Fiches d'identité"
        description="Fiches remplies par les pèlerins, à lire puis à approuver."
      >
        <BoutonExport rapport="identites" />
        <Button
          variant="outline"
          className="bg-card"
          onClick={() => setImpression(true)}
        >
          <Printer className="mr-2 h-4 w-4" aria-hidden />
          Liste à imprimer
        </Button>
      </EnTetePage>
      <CartesStats section="identites" version={liste.version} />
      <ListeAdmin<FicheIdentite>
        ressource="identites"
        version={liste.version}
        cleLigne={(f) => f.idFicheIdentite}
        placeholder="Nom, email ou téléphone…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "nouveau", label: "Nouvelles" },
              { valeur: "encours", label: "En cours" },
              { valeur: "approuve", label: "Approuvées" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Nom complet",
            rendu: (f) => (
              <div className="min-w-0">
                <p className="font-medium">{nomComplet(f)}</p>
                <a
                  href={`mailto:${f.email}`}
                  className="break-all text-sm text-muted-foreground hover:text-primary"
                >
                  {f.email}
                </a>
              </div>
            ),
          },
          {
            titre: "Téléphone",
            rendu: (f) => (
              <a href={`tel:${f.tel}`} className="hover:text-primary">
                {f.tel}
              </a>
            ),
          },
          {
            titre: "Statut",
            rendu: (f) => (
              <Pastille
                ton={f.approuve ? "succes" : f.lu ? "info" : "attention"}
              >
                {f.approuve ? "Approuvée" : f.lu ? "En cours" : "Nouvelle"}
              </Pastille>
            ),
          },
          {
            titre: "Soumise le",
            rendu: (f) => formatDateCourte(f.dateSoumission),
          },
        ]}
        actions={(f) => (
          <>
            <BoutonIcone
              label="Ouvrir la fiche"
              icone={Eye}
              href={`/admin/identities/view/${f.idFicheIdentite}`}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(f)}
            />
          </>
        )}
        vide={{
          icone: IdCard,
          titre: "Aucune fiche d'identité",
          texte: "Les fiches envoyées depuis le site arriveront ici.",
        }}
      />
      <ExportIdentites
        ouvert={impression}
        onClose={() => setImpression(false)}
      />
      {liste.modale}
    </div>
  );
}
