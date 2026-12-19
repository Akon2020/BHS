"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { modifierFichier, urlApercu } from "@/actions/disque";
import { getAdminFileDownloadUrl } from "@/actions/file";
import { ChoixElement } from "@/components/admin/choix-element";
import { formatDateCourte, formatTaille } from "@/lib/media";
import type { FichierDisque } from "@/types/admin";
import type { Categorie } from "@/types/user";
import { IconeFichier } from "./element-disque";

function Apercu({ fichier, index }: { fichier: FichierDisque; index: number }) {
  const piece = fichier.fichiers[index];
  const src = urlApercu(fichier.idFichier, index);
  if (!piece) return null;
  if (piece.typeMime.startsWith("image/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={piece.nomOriginal}
        className="max-h-full max-w-full object-contain"
      />
    );
  }
  if (piece.typeMime.startsWith("video/")) {
    return (
      <video key={src} controls src={src} className="max-h-full max-w-full" />
    );
  }
  if (piece.typeMime.startsWith("audio/")) {
    return <audio key={src} controls src={src} className="w-full px-6" />;
  }
  if (piece.typeMime === "application/pdf") {
    return (
      <iframe
        title={`Aperçu de ${piece.nomOriginal}`}
        src={src}
        className="h-full w-full"
      />
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-6 text-center">
      <IconeFichier fichier={fichier} className="h-14 w-14" />
      <p className="text-sm text-muted-foreground">
        Pas d&apos;aperçu pour ce format. Téléchargez le fichier pour
        l&apos;ouvrir.
      </p>
    </div>
  );
}

interface PanneauFichierProps {
  fichier: FichierDisque | null;
  categories: Categorie[];
  onClose: () => void;
  onChange: (fichier: FichierDisque) => void;
}

/** Aperçu d'un fichier, publication sur le site et lien avec un événement. */
export function PanneauFichier({
  fichier,
  categories,
  onClose,
  onChange,
}: PanneauFichierProps) {
  const [index, setIndex] = useState(0);
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const id = fichier?.idFichier;
  useEffect(() => {
    if (!fichier) return;
    setIndex(0);
    setNom(fichier.nomReference);
    setDescription(fichier.description || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const modifier = async (
    donnees: Parameters<typeof modifierFichier>[1],
    succes?: string,
  ) => {
    if (!fichier) return;
    try {
      setEnvoi(true);
      onChange(await modifierFichier(fichier.idFichier, donnees));
      if (succes) toast({ title: succes });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Modification impossible",
        description: error.message,
      });
    } finally {
      setEnvoi(false);
    }
  };

  const textesModifies =
    !!fichier &&
    (nom.trim() !== fichier.nomReference ||
      description.trim() !== (fichier.description || ""));
  const nombre = fichier?.fichiers.length || 0;

  return (
    <Sheet open={!!fichier} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-xl">
        {fichier && (
          <>
            <SheetHeader className="space-y-1 px-5 pb-4 pr-12 pt-5 text-left">
              <SheetTitle className="break-words leading-snug">
                {fichier.nomReference}
              </SheetTitle>
              <SheetDescription>
                {[
                  formatTaille(fichier.tailleTotale),
                  `ajouté le ${formatDateCourte(fichier.createdAt)}`,
                  fichier.createur && `par ${fichier.createur.nomComplet}`,
                ]
                  .filter(Boolean)
                  .join(" ")}
              </SheetDescription>
            </SheetHeader>

            <div className="relative flex h-72 shrink-0 items-center justify-center bg-muted/60 sm:h-96">
              <Apercu fichier={fichier} index={index} />
              {nombre > 1 && (
                <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    disabled={!index}
                    onClick={() => setIndex(index - 1)}
                    aria-label="Fichier précédent"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="rounded-full bg-background px-3 py-1 text-sm tabular-nums">
                    {index + 1} sur {nombre}
                  </span>
                  <Button
                    size="icon"
                    variant="secondary"
                    disabled={index === nombre - 1}
                    onClick={() => setIndex(index + 1)}
                    aria-label="Fichier suivant"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-6 p-5">
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={getAdminFileDownloadUrl(fichier.idFichier, index)}>
                    <Download className="mr-2 h-4 w-4" aria-hidden />
                    Télécharger
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`/admin/files/edit/${fichier.idFichier}`}>
                    <SlidersHorizontal className="mr-2 h-4 w-4" aria-hidden />
                    Réglages avancés
                  </Link>
                </Button>
              </div>

              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  modifier({ nom, description }, "Fichier mis à jour");
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="pf-nom">Nom</Label>
                  <Input
                    id="pf-nom"
                    required
                    maxLength={150}
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pf-description">Description</Label>
                  <Textarea
                    id="pf-description"
                    rows={3}
                    placeholder="Affichée sur le site si le fichier est publié"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                {textesModifies && (
                  <Button type="submit" disabled={envoi}>
                    {envoi && (
                      <Loader2
                        className="mr-2 h-4 w-4 animate-spin"
                        aria-hidden
                      />
                    )}
                    Enregistrer
                  </Button>
                )}
              </form>

              <section className="space-y-4 rounded-2xl border p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="pf-publie">Publié sur le site</Label>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Visible de tous dans la page Ressources.
                    </p>
                  </div>
                  <Switch
                    id="pf-publie"
                    checked={fichier.statut === "publie"}
                    disabled={envoi}
                    onCheckedChange={(v) =>
                      modifier(
                        { statut: v ? "publie" : "brouillon" },
                        v ? "Fichier publié" : "Fichier retiré du site",
                      )
                    }
                  />
                </div>
                {fichier.statut === "publie" && (
                  <Link
                    href={`/files/${fichier.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    Voir la page publique
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pf-acces">Accès du public</Label>
                    <Select
                      value={fichier.modeAcces}
                      onValueChange={(v) =>
                        modifier({
                          modeAcces: v as FichierDisque["modeAcces"],
                        })
                      }
                    >
                      <SelectTrigger id="pf-acces" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="telechargement">
                          Téléchargement
                        </SelectItem>
                        <SelectItem value="lecture">Lecture seule</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pf-categorie">Catégorie</Label>
                    <Select
                      value={String(fichier.idCategorie || "aucune")}
                      onValueChange={(v) =>
                        modifier({
                          idCategorie: v === "aucune" ? null : Number(v),
                        })
                      }
                    >
                      <SelectTrigger id="pf-categorie" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="aucune">Aucune</SelectItem>
                        {categories.map((c) => (
                          <SelectItem
                            key={c.idCategorie}
                            value={String(c.idCategorie)}
                          >
                            {c.nomCategorie}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>

              <section className="space-y-4 rounded-2xl border p-4">
                <div>
                  <Label htmlFor="pf-evenement">Événement lié</Label>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Facultatif. Une fois publié, le document apparaît sur la
                    page de l&apos;événement.
                  </p>
                </div>
                <div className="flex gap-2">
                  <ChoixElement
                    id="pf-evenement"
                    ressource="evenements"
                    lire={(e) => ({
                      id: e.idEvenement,
                      titre: e.titre,
                      detail: formatDateCourte(e.dateEvenement),
                    })}
                    libelle={fichier.evenement?.titre || "Choisir un événement"}
                    onChoisir={(e) =>
                      modifier(
                        {
                          idEvenement: e.id,
                          lienEvenement:
                            fichier.lienEvenement || "compte_rendu",
                        },
                        "Lien enregistré",
                      )
                    }
                  />
                  {fichier.idEvenement && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Retirer le lien"
                      onClick={() =>
                        modifier({ idEvenement: null }, "Lien retiré")
                      }
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {fichier.idEvenement && (
                  <div className="space-y-2">
                    <Label htmlFor="pf-lien">Ce document est</Label>
                    <Select
                      value={fichier.lienEvenement || "compte_rendu"}
                      onValueChange={(v) =>
                        modifier({
                          idEvenement: fichier.idEvenement,
                          lienEvenement: v as FichierDisque["lienEvenement"],
                        })
                      }
                    >
                      <SelectTrigger id="pf-lien" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="compte_rendu">
                          Un compte rendu
                        </SelectItem>
                        <SelectItem value="recit">Un récit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
