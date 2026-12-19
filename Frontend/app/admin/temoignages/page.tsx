"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Quote, Trash2, X } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createTemoignage,
  deleteTemoignage,
  updateTemoignage,
} from "@/actions/temoignage";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { BoutonExport } from "@/components/admin/bouton-export";
import { BoutonIcone } from "@/components/admin/bouton-icone";
import { ListeAdmin } from "@/components/admin/liste-admin";
import { CartesStats, EnTetePage } from "@/components/admin/page-admin";
import { useGestionListe } from "@/hooks/useGestionListe";
import { formatDateCourte, mediaUrl } from "@/lib/media";
import type { Temoignage, TemoignageStatut } from "@/types/user";

const STATUTS: { valeur: TemoignageStatut; label: string }[] = [
  { valeur: "en_attente", label: "En attente" },
  { valeur: "publie", label: "Publié" },
  { valeur: "brouillon", label: "Brouillon" },
  { valeur: "refuse", label: "Refusé" },
];

const vide = {
  auteur: "",
  fonction: "",
  contenu: "",
  statut: "publie" as TemoignageStatut,
  ordre: "0",
};

export default function TemoignagesPage() {
  const [edition, setEdition] = useState<Temoignage | "nouveau" | null>(null);
  const [form, setForm] = useState(vide);
  const [photo, setPhoto] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const liste = useGestionListe<Temoignage>({
    titre: "Supprimer ce témoignage ?",
    description: (t) =>
      `Le témoignage de ${t.auteur} sera définitivement supprimé.`,
    supprimer: (t) => deleteTemoignage(t.idTemoignage),
    succes: "Témoignage supprimé",
  });

  const ouvrir = (t?: Temoignage) => {
    setPhoto(null);
    setForm(
      t
        ? {
            auteur: t.auteur,
            fonction: t.fonction || "",
            contenu: t.contenu,
            statut: t.statut,
            ordre: String(t.ordre ?? 0),
          }
        : vide,
    );
    setEdition(t || "nouveau");
  };

  const changerStatut = (t: Temoignage, statut: TemoignageStatut) => {
    const fd = new FormData();
    fd.append("statut", statut);
    return liste.executer(
      () => updateTemoignage(t.idTemoignage, fd),
      statut === "publie" ? "Témoignage publié" : "Témoignage refusé",
    );
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition) return;
    const fd = new FormData();
    Object.entries(form).forEach(([cle, v]) => fd.append(cle, v.trim()));
    if (photo) fd.append("image", photo);
    setEnvoi(true);
    const ok = await liste.executer(
      () =>
        edition === "nouveau"
          ? createTemoignage(fd)
          : updateTemoignage(edition.idTemoignage, fd),
      edition === "nouveau" ? "Témoignage ajouté" : "Témoignage mis à jour",
    );
    setEnvoi(false);
    if (ok) setEdition(null);
  };

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Témoignages"
        description="Le public peut témoigner depuis le site. Relisez chaque texte avant de le publier."
      >
        <BoutonExport rapport="temoignages" />
        <Button onClick={() => ouvrir()}>
          <Plus className="mr-2 h-4 w-4" aria-hidden />
          Ajouter
        </Button>
      </EnTetePage>
      <CartesStats section="temoignages" version={liste.version} />
      <ListeAdmin<Temoignage>
        ressource="temoignages"
        version={liste.version}
        cleLigne={(t) => t.idTemoignage}
        placeholder="Auteur ou contenu…"
        classeGrille="grid grid-cols-1 gap-4 lg:grid-cols-2"
        filtres={[
          {
            cle: "statut",
            tous: "Tous les statuts",
            options: STATUTS,
          },
          {
            cle: "source",
            tous: "Toutes les origines",
            options: [
              { valeur: "public", label: "Déposés par le public" },
              { valeur: "admin", label: "Ajoutés par l'équipe" },
            ],
          },
        ]}
        carte={(t) => (
          <article className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-5">
            <header className="flex items-start gap-3">
              <Avatar className="h-11 w-11">
                <AvatarImage
                  src={mediaUrl(t.photo)}
                  alt=""
                  className="object-cover"
                />
                <AvatarFallback>{t.auteur.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t.auteur}</p>
                <p className="text-sm text-muted-foreground">
                  {[t.fonction, formatDateCourte(t.createdAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {t.email && (
                  <a
                    href={`mailto:${t.email}`}
                    className="break-all text-sm text-muted-foreground hover:text-primary"
                  >
                    {t.email}
                  </a>
                )}
              </div>
              <div className="flex flex-wrap justify-end gap-1.5">
                {t.source === "public" && <Pastille ton="info">Public</Pastille>}
                <BadgeStatut statut={t.statut} />
              </div>
            </header>
            <p className="line-clamp-6 whitespace-pre-line break-words text-sm leading-relaxed">
              {t.contenu}
            </p>
            <footer className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
              {t.statut !== "publie" && (
                <Button size="sm" onClick={() => changerStatut(t, "publie")}>
                  <Check className="mr-1 h-4 w-4" aria-hidden />
                  Publier
                </Button>
              )}
              {t.statut !== "refuse" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => changerStatut(t, "refuse")}
                >
                  <X className="mr-1 h-4 w-4" aria-hidden />
                  {t.statut === "publie" ? "Retirer du site" : "Refuser"}
                </Button>
              )}
              <div className="ml-auto flex gap-1">
                <BoutonIcone
                  label="Modifier"
                  icone={Pencil}
                  onClick={() => ouvrir(t)}
                />
                <BoutonIcone
                  label="Supprimer"
                  icone={Trash2}
                  danger
                  onClick={() => liste.demanderSuppression(t)}
                />
              </div>
            </footer>
          </article>
        )}
        vide={{
          icone: Quote,
          titre: "Aucun témoignage",
          texte: "Les témoignages déposés sur le site arriveront ici.",
        }}
      />

      <Dialog open={!!edition} onOpenChange={(o) => !o && setEdition(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {edition === "nouveau"
                ? "Ajouter un témoignage"
                : "Modifier le témoignage"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={enregistrer} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tm-auteur">Auteur</Label>
                <Input
                  id="tm-auteur"
                  required
                  value={form.auteur}
                  onChange={(e) => setForm({ ...form, auteur: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tm-fonction">Lien avec le groupe</Label>
                <Input
                  id="tm-fonction"
                  placeholder="Ex. Membre depuis 2018"
                  value={form.fonction}
                  onChange={(e) =>
                    setForm({ ...form, fonction: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tm-contenu">Témoignage</Label>
              <Textarea
                id="tm-contenu"
                rows={7}
                required
                value={form.contenu}
                onChange={(e) => setForm({ ...form, contenu: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tm-statut">Statut</Label>
                <Select
                  value={form.statut}
                  onValueChange={(v) =>
                    setForm({ ...form, statut: v as TemoignageStatut })
                  }
                >
                  <SelectTrigger id="tm-statut" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUTS.map((s) => (
                      <SelectItem key={s.valeur} value={s.valeur}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tm-ordre">Position d&apos;affichage</Label>
                <Input
                  id="tm-ordre"
                  type="number"
                  value={form.ordre}
                  onChange={(e) => setForm({ ...form, ordre: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tm-photo">Photo (facultatif)</Label>
              <Input
                id="tm-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEdition(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={envoi}>
                {envoi ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {liste.modale}
    </div>
  );
}
