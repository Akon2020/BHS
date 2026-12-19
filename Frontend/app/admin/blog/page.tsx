"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, FileText, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteBlog } from "@/actions/blog";
import { getAllCategories } from "@/actions/categorie";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { Blog, Categorie } from "@/types/user";

export default function BlogAdminPage() {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const liste = useGestionListe<Blog>({
    titre: "Supprimer cet article ?",
    description: (b) =>
      `« ${b.titre} » et ses commentaires seront définitivement supprimés.`,
    supprimer: (b) => deleteBlog(b.idBlog),
    succes: "Article supprimé",
  });

  useEffect(() => {
    getAllCategories()
      .then((r) => setCategories(r.categories))
      .catch(() => setCategories([]));
  }, []);

  return (
    <div className="space-y-6">
      <EnTetePage titre="Blog" description="Articles publiés et brouillons.">
        <BoutonExport rapport="articles" />
        <Button asChild>
          <Link href="/admin/blog/new">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Nouvel article
          </Link>
        </Button>
      </EnTetePage>
      <CartesStats section="blog" version={liste.version} />
      <ListeAdmin<Blog>
        ressource="articles"
        version={liste.version}
        cleLigne={(b) => b.idBlog}
        placeholder="Titre, extrait ou mot-clé…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "publie", label: "Publiés" },
              { valeur: "brouillon", label: "Brouillons" },
            ],
          },
          {
            cle: "categorie",
            tous: "Toutes les catégories",
            options: categories.map((c) => ({
              valeur: String(c.idCategorie),
              label: c.nomCategorie,
            })),
          },
        ]}
        colonnes={[
          {
            titre: "Article",
            className: "w-2/5",
            rendu: (b) => (
              <Link
                href={`/admin/blog/view/${b.idBlog}`}
                className="font-medium hover:text-primary hover:underline"
              >
                {b.titre}
              </Link>
            ),
          },
          { titre: "Auteur", rendu: (b) => b.auteur?.nomComplet || "-" },
          {
            titre: "Catégorie",
            rendu: (b) => b.categorie?.nomCategorie || "-",
          },
          { titre: "Statut", rendu: (b) => <BadgeStatut statut={b.statut} /> },
          { titre: "Créé le", rendu: (b) => formatDateCourte(b.createdAt) },
        ]}
        actions={(b) => (
          <>
            <BoutonIcone
              label="Voir"
              icone={Eye}
              href={`/admin/blog/view/${b.idBlog}`}
            />
            <BoutonIcone
              label="Modifier"
              icone={Pencil}
              href={`/admin/blog/edit/${b.idBlog}`}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(b)}
            />
          </>
        )}
        vide={{
          icone: FileText,
          titre: "Aucun article",
          texte: "Écrivez le premier article du blog.",
        }}
      />
      {liste.modale}
    </div>
  );
}
