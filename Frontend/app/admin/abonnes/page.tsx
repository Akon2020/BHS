"use client";

import { useState } from "react";
import { Eye, Pencil, Plus, Trash2, UserPlus } from "lucide-react";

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
  addAbonne,
  deleteAbonne,
  updateAbonne,
  type Abonne,
} from "@/actions/abonne";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte } from "@/lib/media";

export default function AdminAbonnesPage() {
  // `{}` ouvre l'ajout, un abonné ouvre sa modification.
  const [form, setForm] = useState<Partial<Abonne> | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const liste = useGestionListe<Abonne>({
    titre: "Supprimer cet abonné ?",
    description: (a) =>
      `${a.nomComplet} (${a.email}) ne recevra plus la newsletter.`,
    supprimer: (a) => deleteAbonne(a.idAbonne),
    succes: "Abonné supprimé",
  });

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const donnees = {
      nomComplet: (form.nomComplet || "").trim(),
      email: (form.email || "").trim(),
    };
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        form.idAbonne
          ? updateAbonne(form.idAbonne, donnees)
          : addAbonne(donnees),
      form.idAbonne ? "Abonné modifié" : "Abonné ajouté",
    );
    setEnvoi(false);
    if (ok) setForm(null);
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Abonnés"
        description="Personnes inscrites à la newsletter."
      >
        <BoutonExport rapport="abonnes" />
        <Button onClick={() => setForm({})}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Ajouter un abonné
        </Button>
      </EnTetePage>
      <CartesStats section="abonnes" version={liste.version} />
      <ListeAdmin<Abonne>
        ressource="abonnes"
        version={liste.version}
        cleLigne={(a) => a.idAbonne}
        placeholder="Nom ou email…"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: [
              { valeur: "actif", label: "Actifs" },
              { valeur: "inactif", label: "Inactifs" },
              { valeur: "desabonne", label: "Désabonnés" },
            ],
          },
        ]}
        colonnes={[
          {
            titre: "Abonné",
            rendu: (a) => (
              <div className="min-w-0">
                <p className="font-medium">{a.nomComplet}</p>
                <p className="break-all text-sm text-muted-foreground">
                  {a.email}
                </p>
              </div>
            ),
          },
          { titre: "Statut", rendu: (a) => <BadgeStatut statut={a.statut} /> },
          {
            titre: "Abonné le",
            rendu: (a) => formatDateCourte(a.dateAbonnement),
          },
        ]}
        actions={(a) => (
          <>
            <BoutonIcone
              label="Voir"
              icone={Eye}
              href={`/admin/abonnes/view/${a.idAbonne}`}
            />
            <BoutonIcone
              label="Modifier"
              icone={Pencil}
              onClick={() => setForm(a)}
            />
            <BoutonIcone
              label="Supprimer"
              icone={Trash2}
              danger
              onClick={() => liste.demanderSuppression(a)}
            />
          </>
        )}
        vide={{ icone: UserPlus, titre: "Aucun abonné" }}
      />

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form?.idAbonne ? "Modifier l'abonné" : "Ajouter un abonné"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={enregistrer} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="abonne-nom">Nom complet</Label>
              <Input
                id="abonne-nom"
                required
                value={form?.nomComplet || ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nomComplet: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="abonne-email">Email</Label>
              <Input
                id="abonne-email"
                type="email"
                required
                value={form?.email || ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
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
                {form?.idAbonne ? "Enregistrer" : "Ajouter"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
