"use client";

import Link from "next/link";
import { Check, MessageSquare, Trash2, X } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { deleteCommentaire, modererCommentaire } from "@/actions/comment";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { Commentaire, CommentaireStatut } from "@/types/user";

export default function CommentsModerationPage() {
  const liste = useGestionListe<Commentaire>({
    titre: "Supprimer ce commentaire ?",
    description: (c) =>
      `Le commentaire de ${c.nomComplet} sera définitivement supprimé.`,
    supprimer: (c) => deleteCommentaire(c.idCommentaire),
    succes: "Commentaire supprimé",
  });

  const moderer = (c: Commentaire, statut: CommentaireStatut) =>
    liste.executer(
      () => modererCommentaire(c.idCommentaire, { statut }),
      statut === "approuve" ? "Commentaire approuvé" : "Commentaire refusé",
    );

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Commentaires"
        description="Un commentaire n'apparaît sur le blog qu'une fois approuvé."
      >
        <BoutonExport rapport="commentaires" />
      </EnTetePage>
      <CartesStats section="commentaires" version={liste.version} />
      <ListeAdmin<Commentaire>
        ressource="commentaires"
        version={liste.version}
        cleLigne={(c) => c.idCommentaire}
        placeholder="Auteur, email ou texte…"
        classeGrille="grid grid-cols-1 gap-4 xl:grid-cols-2"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            defaut: "attente",
            options: [
              { valeur: "attente", label: "En attente" },
              { valeur: "approuve", label: "Approuvés" },
              { valeur: "rejete", label: "Refusés" },
              { valeur: "spam", label: "Indésirables" },
            ],
          },
        ]}
        carte={(c) => (
          <article className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-5">
            <header className="flex items-start gap-3">
              <Avatar>
                <AvatarFallback>{c.nomComplet.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{c.nomComplet}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {c.email}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-1.5">
                {c.idCommentaireParent && <Pastille>Réponse</Pastille>}
                <BadgeStatut statut={c.statut} />
              </div>
            </header>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">
              {c.contenu}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateCourte(c.dateCommentaire)}
              {c.blog && (
                <>
                  {" sur "}
                  <Link
                    href={`/admin/blog/view/${c.blog.idBlog}`}
                    className="font-medium text-foreground hover:underline"
                  >
                    {c.blog.titre}
                  </Link>
                </>
              )}
            </p>
            <footer className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
              {c.statut !== "approuve" && (
                <Button size="sm" onClick={() => moderer(c, "approuve")}>
                  <Check className="mr-1 h-4 w-4" aria-hidden />
                  Approuver
                </Button>
              )}
              {c.statut !== "rejete" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => moderer(c, "rejete")}
                >
                  <X className="mr-1 h-4 w-4" aria-hidden />
                  Refuser
                </Button>
              )}
              <BoutonIcone
                label="Supprimer"
                icone={Trash2}
                danger
                className="ml-auto"
                onClick={() => liste.demanderSuppression(c)}
              />
            </footer>
          </article>
        )}
        vide={{
          icone: MessageSquare,
          titre: "Aucun commentaire",
          texte: "Les commentaires des lecteurs arriveront ici.",
        }}
      />
      {liste.modale}
    </div>
  );
}
