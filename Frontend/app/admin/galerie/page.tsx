"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Images, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteGalerie } from "@/actions/galerie";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte, mediaUrl } from "@/lib/media";
import type { Galerie } from "@/types/user";

export default function GalerieAdminPage() {
  const liste = useGestionListe<Galerie>({
    titre: "Supprimer cet album ?",
    description: (g) =>
      `« ${g.titre} » et toutes ses photos seront définitivement supprimés.`,
    supprimer: (g) => deleteGalerie(g.idGalerie),
    succes: "Album supprimé",
  });

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Galerie"
        description="Un album par activité, à relier si vous le souhaitez à un événement."
      >
        <BoutonExport rapport="galeries" />
        <Button asChild>
          <Link href="/admin/galerie/nouveau">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Nouvel album
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="galerie" version={liste.version} />
      <ListeAdmin<Galerie>
        ressource="galeries"
        version={liste.version}
        cleLigne={(g) => g.idGalerie}
        placeholder="Titre, lieu ou description…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "publie", label: "Publiés" },
              { valeur: "brouillon", label: "Brouillons" },
            ],
          },
        ]}
        carte={(g) => {
          const src = mediaUrl(g.imageCouverture);
          const nb = Number(g.nombrePhotos ?? 0);
          return (
            <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card">
              <Link
                href={`/admin/galerie/${g.idGalerie}`}
                className="relative block aspect-[16/10] bg-muted"
                aria-label={`Ouvrir ${g.titre}`}
              >
                {src ? (
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center">
                    <Images
                      className="h-10 w-10 text-muted-foreground/40"
                      aria-hidden
                    />
                  </span>
                )}
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="line-clamp-2 font-semibold leading-snug">
                    {g.titre}
                  </p>
                  <BadgeStatut statut={g.statut} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {[
                    formatDateCourte(g.dateActivite),
                    `${nb} photo${nb > 1 ? "s" : ""}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                    {g.evenement && (
                      <>
                        <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="truncate">{g.evenement.titre}</span>
                      </>
                    )}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <BoutonIcone
                      label={`Modifier ${g.titre}`}
                      icone={Pencil}
                      href={`/admin/galerie/${g.idGalerie}`}
                    />
                    <BoutonIcone
                      label={`Supprimer ${g.titre}`}
                      icone={Trash2}
                      danger
                      onClick={() => liste.demanderSuppression(g)}
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        }}
        vide={{
          icone: Images,
          titre: "Aucun album",
          texte: "Créez le premier album pour alimenter la galerie du site.",
        }}
      />
      {liste.modale}
    </div>
  );
}
