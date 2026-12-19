"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Images,
  Newspaper,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import {
  getLiensEvenement,
  updateLiensEvenement,
} from "@/actions/liens-evenement";
import type { RessourceListe } from "@/actions/admin";
import { BadgeStatut } from "@/components/admin/badge-statut";
import { ChoixElement } from "@/components/admin/choix-element";
import { formatDateCourte } from "@/lib/media";
import type { LiensEvenement } from "@/types/admin";

type Cle = "galeries" | "articles" | "recits" | "comptesRendus";

interface Lie {
  id: number;
  titre: string;
  statut: string;
  lien: string;
}

interface Famille {
  cle: Cle;
  titre: string;
  aide: string;
  ajouter: string;
  icone: LucideIcon;
  ressource: RessourceListe;
  fixes?: Record<string, string>;
  lire: (ligne: any) => { id: number; titre: string; detail?: string };
  lies: (liens: LiensEvenement) => Lie[];
}

const documents = (type: "recit" | "compte_rendu") => (liens: LiensEvenement) =>
  liens.documents
    .filter((d) => (d.lienEvenement || "compte_rendu") === type)
    .map((d) => ({
      id: d.idFichier,
      titre: d.nomReference,
      statut: d.statut,
      lien: `/admin/files/view/${d.idFichier}`,
    }));

const lireDocument = (f: any) => ({
  id: f.idFichier,
  titre: f.nomReference,
  detail: f.evenement ? `Lié à ${f.evenement.titre}` : undefined,
});

const FAMILLES: Famille[] = [
  {
    cle: "galeries",
    titre: "Albums photos",
    aide: "Photos de l'événement dans la galerie.",
    ajouter: "Lier un album",
    icone: Images,
    ressource: "galeries",
    lire: (g) => ({
      id: g.idGalerie,
      titre: g.titre,
      detail: formatDateCourte(g.dateActivite),
    }),
    lies: (l) =>
      l.galeries.map((g) => ({
        id: g.idGalerie,
        titre: g.titre,
        statut: g.statut,
        lien: `/admin/galerie/${g.idGalerie}`,
      })),
  },
  {
    cle: "articles",
    titre: "Récits du blog",
    aide: "Articles qui racontent l'événement.",
    ajouter: "Lier un article",
    icone: Newspaper,
    ressource: "articles",
    lire: (b) => ({
      id: b.idBlog,
      titre: b.titre,
      detail: formatDateCourte(b.createdAt),
    }),
    lies: (l) =>
      l.articles.map((a) => ({
        id: a.idBlog,
        titre: a.titre,
        statut: a.statut,
        lien: `/admin/blog/view/${a.idBlog}`,
      })),
  },
  {
    cle: "recits",
    titre: "Récits en document",
    aide: "Témoignage ou récit déposé dans Fichiers.",
    ajouter: "Lier un document",
    icone: BookOpen,
    ressource: "disque",
    fixes: { vue: "recents" },
    lire: lireDocument,
    lies: documents("recit"),
  },
  {
    cle: "comptesRendus",
    titre: "Comptes rendus",
    aide: "Rapport ou procès-verbal déposé dans Fichiers.",
    ajouter: "Lier un document",
    icone: FileText,
    ressource: "disque",
    fixes: { vue: "recents" },
    lire: lireDocument,
    lies: documents("compte_rendu"),
  },
];

/** Albums, récits et comptes rendus rattachés à un événement. */
export function ContenusLies({ idEvenement }: { idEvenement: number }) {
  const [liens, setLiens] = useState<LiensEvenement | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    getLiensEvenement(idEvenement)
      .then(setLiens)
      .catch((e) => setErreur(e.message));
  }, [idEvenement]);

  const enregistrer = async (cle: Cle, ids: number[], succes: string) => {
    try {
      setLiens(await updateLiensEvenement(idEvenement, { [cle]: ids }));
      toast({ title: succes });
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Lien non enregistré",
        description: e.message,
      });
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Contenus liés</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Facultatif. Les contenus publiés s&apos;affichent sur la page publique
        de l&apos;événement.
      </p>
      {erreur ? (
        <p className="mt-4 text-sm text-destructive">{erreur}</p>
      ) : !liens ? (
        <Skeleton className="mt-5 h-40 rounded-xl" />
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
          {FAMILLES.map((f) => {
            const lies = f.lies(liens);
            const ids = lies.map((l) => l.id);
            return (
              <div key={f.cle} className="min-w-0 space-y-3">
                <div className="flex items-start gap-3">
                  <f.icone
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <div>
                    <h3 className="text-sm font-medium">{f.titre}</h3>
                    <p className="text-xs text-muted-foreground">{f.aide}</p>
                  </div>
                </div>
                {lies.length > 0 && (
                  <ul className="divide-y rounded-xl border">
                    {lies.map((l) => (
                      <li
                        key={l.id}
                        className="flex items-center gap-2 py-1 pl-3 pr-1"
                      >
                        <Link
                          href={l.lien}
                          className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary"
                        >
                          {l.titre}
                        </Link>
                        <BadgeStatut statut={l.statut} />
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Délier ${l.titre}`}
                          onClick={() =>
                            enregistrer(
                              f.cle,
                              ids.filter((id) => id !== l.id),
                              "Lien retiré",
                            )
                          }
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <ChoixElement
                  ressource={f.ressource}
                  fixes={f.fixes}
                  lire={f.lire}
                  exclus={ids}
                  libelle={f.ajouter}
                  onChoisir={(e) =>
                    enregistrer(f.cle, [...ids, e.id], "Contenu lié")
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
