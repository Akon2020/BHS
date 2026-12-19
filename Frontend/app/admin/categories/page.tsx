"use client";

import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategorie,
  deleteCategorie,
  updateCategorie,
} from "@/actions/categorie";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";
import type { Categorie } from "@/types/user";

export default function CategoriesAdminPage() {
  // `{}` ouvre le formulaire de création, une catégorie celui d'édition.
  const [form, setForm] = useState<Partial<Categorie> | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const liste = useGestionListe<Categorie>({
    titre: "Supprimer cette catégorie ?",
    description: (c) =>
      `« ${c.nomCategorie} » sera supprimée. Les articles et fichiers classés dedans n'auront plus de catégorie.`,
    supprimer: (c) => deleteCategorie(c.idCategorie),
    succes: "Catégorie supprimée",
  });

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const nom = form?.nomCategorie?.trim();
    if (!form || !nom) return;
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        form.idCategorie
          ? updateCategorie(form.idCategorie, nom)
          : createCategorie(nom),
      form.idCategorie ? "Catégorie mise à jour" : "Catégorie créée",
    );
    setEnvoi(false);
    if (ok) setForm(null);
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Catégories"
        description="Elles classent les articles du blog et les fichiers publiés."
      >
        <Button onClick={() => setForm({})}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Nouvelle catégorie
        </Button>
      </EnTetePage>
      <CartesStats section="categories" version={liste.version} />
      <ListeAdmin<Categorie>
        ressource="categories"
        version={liste.version}
        cleLigne={(c) => c.idCategorie}
        placeholder="Nom de la catégorie…"
        colonnes={[
          {
            titre: "Nom",
            rendu: (c) => (
              <div>
                <p className="font-medium">{c.nomCategorie}</p>
                <p className="text-xs text-muted-foreground">{c.slug}</p>
              </div>
            ),
          },
          { titre: "Articles", rendu: (c) => c.nombreArticles ?? 0 },
          { titre: "Fichiers", rendu: (c) => c.nombreFichiers ?? 0 },
          { titre: "Créée le", rendu: (c) => formatDateCourte(c.createdAt) },
        ]}
        actions={(c) => (
          <>
            <BoutonIcone
              label="Renommer"
              icone={Pencil}
              onClick={() => setForm(c)}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(c)}
            />
          </>
        )}
        vide={{ icone: Tags, titre: "Aucune catégorie" }}
      />

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form?.idCategorie ? "Renommer la catégorie" : "Nouvelle catégorie"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={enregistrer} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="nom-categorie">Nom</Label>
              <Input
                id="nom-categorie"
                autoFocus
                required
                value={form?.nomCategorie || ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nomCategorie: e.target.value }))
                }
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setForm(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                {form?.idCategorie ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
