"use client";

import Link from "next/link";
import { Eye, Mail, Pencil, Plus, Send, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteNewsletter, sendNewsletter } from "@/actions/newsletter";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { useConfirmation } from "@/components/admin/confirmation";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte, formatDateHeure } from "@/lib/media";
import type { Newsletter } from "@/types/user";

export default function NewsletterAdminPage() {
  const liste = useGestionListe<Newsletter>({
    titre: "Supprimer cette newsletter ?",
    description: (n) => `« ${n.titreInterne} » sera définitivement supprimée.`,
    supprimer: (n) => deleteNewsletter(n.idNewsletter),
    succes: "Newsletter supprimée",
  });
  const { confirmer, dialogue } = useConfirmation();

  const envoyer = async (n: Newsletter) => {
    const ok = await confirmer({
      titre: "Envoyer cette newsletter ?",
      texte: `« ${n.objetMail} » partira à tous les abonnés actifs. Un envoi ne peut pas être annulé.`,
      action: "Envoyer maintenant",
    });
    if (ok) {
      liste.executer(() => sendNewsletter(n.idNewsletter), "Envoi démarré");
    }
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Newsletter"
        description="Campagnes envoyées aux abonnés actifs."
      >
        <BoutonExport rapport="newsletters" />
        <Button asChild>
          <Link href="/admin/newsletter/new">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Nouvelle newsletter
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="newsletters" version={liste.version} />
      <ListeAdmin<Newsletter>
        ressource="newsletters"
        version={liste.version}
        cleLigne={(n) => n.idNewsletter}
        placeholder="Titre ou objet…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "envoye", label: "Envoyées" },
              { valeur: "programme", label: "Programmées" },
              { valeur: "brouillon", label: "Brouillons" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Newsletter",
            className: "w-2/5",
            rendu: (n) => (
              <div>
                <Link
                  href={`/admin/newsletter/view/${n.idNewsletter}`}
                  className="font-medium hover:text-primary hover:underline"
                >
                  {n.titreInterne}
                </Link>
                <p className="text-sm text-muted-foreground">{n.objetMail}</p>
              </div>
            ),
          },
          {
            titre: "Statut",
            rendu: (n) =>
              n.statut !== "envoye" && n.dateEnvoi ? (
                <Pastille ton="info">Envoi en cours</Pastille>
              ) : (
                <BadgeStatut statut={n.statut} />
              ),
          },
          { titre: "Envois réussis", rendu: (n) => n.destinataires ?? 0 },
          {
            titre: "Date",
            rendu: (n) =>
              n.statut === "programme"
                ? `Prévue le ${formatDateHeure(n.dateProgrammee)}`
                : formatDateCourte(n.dateEnvoi || n.createdAt),
          },
        ]}
        actions={(n) => (
          <>
            <BoutonIcone
              label="Voir"
              icone={Eye}
              href={`/admin/newsletter/view/${n.idNewsletter}`}
            />
            {n.statut !== "envoye" && !n.dateEnvoi && (
              <>
                <BoutonIcone
                  label={n.statut === "programme" ? "Reprogrammer" : "Modifier"}
                  icone={Pencil}
                  href={`/admin/newsletter/${n.idNewsletter}/edit`}
                />
                <BoutonIcone
                  label="Envoyer maintenant"
                  icone={Send}
                  onClick={() => envoyer(n)}
                />
              </>
            )}
            {n.statut !== "envoye" && (
              <BoutonIcone
                label="Supprimer"
                icone={Trash2}
                danger
                onClick={() => liste.demanderSuppression(n)}
              />
            )}
          </>
        )}
        vide={{ icone: Mail, titre: "Aucune newsletter" }}
      />
      {liste.modale}
      {dialogue}
    </div>
  );
}
