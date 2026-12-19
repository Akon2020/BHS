"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Pencil, Plus, Trash2, UserRound, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteEquipe } from "@/actions/equipe";
import { Pastille } from "@/components/admin/badge-statut";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { mediaUrl } from "@/lib/media";
import type { Equipe } from "@/types/user";

export default function TeamAdminPage() {
  const liste = useGestionListe<Equipe>({
    titre: "Supprimer ce membre ?",
    description: (m) => `${m.nomComplet} sera retiré de l'équipe.`,
    supprimer: (m) => deleteEquipe(m.idEquipe),
    succes: "Membre supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Équipe"
        description="Membres internes et leurs fonctions, dans l'ordre d'affichage."
      >
        <Button asChild>
          <Link href="/admin/team/new">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Ajouter un membre
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="equipe" version={liste.version} />
      <ListeAdmin<Equipe>
        ressource="equipe"
        version={liste.version}
        cleLigne={(m) => m.idEquipe}
        placeholder="Nom ou fonction…"
        classeGrille="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
        filtres={[
          {
            cle: "actif",
            tous: "Actifs et inactifs",
            options: [
              { valeur: "oui", label: "Actifs" },
              { valeur: "non", label: "Inactifs" },
            ],
          },
        ]}
        carte={(m) => {
          const photo = mediaUrl(m.photoProfil);
          return (
            <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card">
              <div className="relative aspect-[4/3] bg-muted">
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <UserRound
                      className="h-12 w-12 text-muted-foreground/40"
                      aria-hidden
                    />
                  </div>
                )}
                {!m.actif && (
                  <Pastille className="absolute left-3 top-3 bg-background text-foreground">
                    Inactif
                  </Pastille>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold">{m.nomComplet}</p>
                <p className="text-sm text-primary">{m.fonction}</p>
                {m.biographie && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {m.biographie}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-4">
                  <p className="text-xs text-muted-foreground">
                    Position {m.ordre}
                  </p>
                  <div className="flex gap-1">
                    <BoutonIcone
                      label="Voir"
                      icone={Eye}
                      href={`/admin/team/${m.idEquipe}/view`}
                    />
                    <BoutonIcone
                      label="Modifier"
                      icone={Pencil}
                      href={`/admin/team/${m.idEquipe}/edit`}
                    />
                    <BoutonIcone
                      label="Supprimer"
                      icone={Trash2}
                      danger
                      onClick={() => liste.demanderSuppression(m)}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        }}
        vide={{ icone: Users, titre: "Aucun membre dans l'équipe" }}
      />
      {liste.modale}
    </div>
  );
}
