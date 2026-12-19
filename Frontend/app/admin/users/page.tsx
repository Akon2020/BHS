"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, Trash2, Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { deleteUser } from "@/actions/users";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import AddUserModal from "@/components/modals/add-user-modal";
import EditUserModal from "@/components/modals/edit-user-modal";
import { useGestionListe } from "@/hooks/useGestionListe";
import { getRoleLabel } from "@/lib/auth";
import { formatDateCourte, mediaUrl } from "@/lib/media";
import type { User } from "@/types/user";

export default function UsersPage() {
  const [ajout, setAjout] = useState(false);
  const [edition, setEdition] = useState<User | null>(null);
  const liste = useGestionListe<User>({
    titre: "Supprimer cet utilisateur ?",
    description: (u) =>
      `Le compte de ${u.nomComplet} sera définitivement supprimé.`,
    supprimer: (u) => deleteUser(u.idUtilisateur),
    succes: "Utilisateur supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Utilisateurs"
        description="Comptes ayant accès au site et à l'administration."
      >
        <BoutonExport rapport="utilisateurs" />
        <Button onClick={() => setAjout(true)}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Nouvel utilisateur
        </Button>
      </EnTetePage>
      <CartesStats section="utilisateurs" version={liste.version} />
      <ListeAdmin<User>
        ressource="utilisateurs"
        version={liste.version}
        cleLigne={(u) => u.idUtilisateur}
        placeholder="Nom ou email…"
        filtres={[
          {
            cle: "role",
            tous: "Tous les rôles",
            options: [
              { valeur: "admin", label: "Administrateurs" },
              { valeur: "editeur", label: "Éditeurs" },
              { valeur: "membre", label: "Membres" },
            ],
          },
          {
            cle: "activite",
            tous: "Toutes les activités",
            options: [
              { valeur: "actif", label: "Déjà connectés" },
              { valeur: "jamais", label: "Jamais connectés" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Utilisateur",
            rendu: (u) => (
              <div className="flex min-w-0 items-center gap-3">
                <Avatar>
                  <AvatarImage
                    src={mediaUrl(u.avatar)}
                    alt=""
                    className="object-cover"
                  />
                  <AvatarFallback>{u.nomComplet.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <Link
                    href={`/admin/users/${u.idUtilisateur}`}
                    className="font-medium hover:text-primary hover:underline"
                  >
                    {u.nomComplet}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">
                    {u.email}
                  </p>
                </div>
              </div>
            ),
          },
          {
            titre: "Rôle",
            rendu: (u) => (
              <Pastille
                ton={
                  u.role === "admin"
                    ? "primaire"
                    : u.role === "editeur"
                      ? "info"
                      : "neutre"
                }
              >
                {getRoleLabel(u.role)}
              </Pastille>
            ),
          },
          {
            titre: "Dernière connexion",
            rendu: (u) =>
              u.derniereConnexion
                ? new Date(u.derniereConnexion).toLocaleString("fr-FR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : "Jamais",
          },
          { titre: "Créé le", rendu: (u) => formatDateCourte(u.createdAt) },
        ]}
        actions={(u) => (
          <>
            <BoutonIcone
              label="Voir le profil"
              icone={Eye}
              href={`/admin/users/${u.idUtilisateur}`}
            />
            <BoutonIcone
              label="Modifier"
              icone={Pencil}
              onClick={() => setEdition(u)}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(u)}
            />
          </>
        )}
        vide={{ icone: Users, titre: "Aucun utilisateur" }}
      />
      <AddUserModal
        isOpen={ajout}
        onClose={() => setAjout(false)}
        onSuccess={liste.recharger}
      />
      <EditUserModal
        isOpen={!!edition}
        onClose={() => setEdition(null)}
        user={
          edition && {
            id: edition.idUtilisateur,
            name: edition.nomComplet,
            email: edition.email,
            role: edition.role,
          }
        }
        onSuccess={liste.recharger}
      />
      {liste.modale}
    </div>
  );
}
