"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Globe,
  HardDrive,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  RotateCcw,
  Search,
  Star,
  StarOff,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { getAllCategories } from "@/actions/categorie";
import {
  creerDossier,
  deplacerElements,
  dupliquerFichiers,
  envoyerFichier,
  explorerDisque,
  mettreCorbeille,
  modifierFichier,
  renommerDossier,
  restaurerElements,
  supprimerElements,
  type SelectionDisque,
} from "@/actions/disque";
import { getAdminFileDownloadUrl } from "@/actions/file";
import { BoutonExport } from "@/components/admin/bouton-export";
import { useConfirmation } from "@/components/admin/confirmation";
import {
  CartesStats,
  EnTetePage,
  EtatVide,
} from "@/components/admin/page-admin";
import { PaginationAdmin } from "@/components/admin/pagination-admin";
import { useAuth } from "@/hooks/useAuth";
import { useGestionListe } from "@/hooks/useGestionListe";
import { cn } from "@/lib/utils";
import type {
  ContenuDisque,
  DossierDisque,
  FichierDisque,
  VueDisque,
} from "@/types/admin";
import type { Categorie } from "@/types/user";
import { ElementDisque, type ActionElement } from "./element-disque";
import { ModaleDeplacer, ModaleNom } from "./modales";
import { PanneauFichier } from "./panneau-fichier";

const VUES = [
  { cle: "dossier", label: "Mon disque", icone: HardDrive },
  { cle: "recents", label: "Récents", icone: Clock },
  { cle: "favoris", label: "Favoris", icone: Star },
  { cle: "publies", label: "Publiés", icone: Globe },
  { cle: "corbeille", label: "Corbeille", icone: Trash2 },
] as const;

const TYPES = [
  ["all", "Tous les types"],
  ["image", "Images"],
  ["video", "Vidéos"],
  ["audio", "Audio"],
  ["pdf", "PDF"],
  ["document", "Documents"],
  ["archive", "Archives"],
];

const TRIS = [
  ["nom:asc", "Nom"],
  ["date:desc", "Plus récents"],
  ["taille:desc", "Plus lourds"],
];

const VIDES: Record<VueDisque, [string, string]> = {
  dossier: [
    "Ce dossier est vide",
    "Déposez des fichiers ici, ou utilisez le bouton Importer.",
  ],
  recents: ["Aucun fichier", "Les derniers fichiers modifiés seront ici."],
  favoris: [
    "Aucun favori",
    "Ajoutez une étoile à un fichier pour le retrouver vite.",
  ],
  publies: [
    "Aucun fichier publié",
    "Ouvrez un fichier puis activez « Publié sur le site ».",
  ],
  corbeille: ["La corbeille est vide", ""],
};

const PAR_PAGE = 40;
const CLE_AFFICHAGE = "bhs-disque-affichage";
const cleDossier = (d: DossierDisque) => `d${d.idDossier}`;
const cleFichier = (f: FichierDisque) => `f${f.idFichier}`;

const decoder = (cles: string[]): SelectionDisque => ({
  dossiers: cles.filter((c) => c[0] === "d").map((c) => Number(c.slice(1))),
  fichiers: cles.filter((c) => c[0] === "f").map((c) => Number(c.slice(1))),
});

interface Envoi {
  fait: number;
  total: number;
  part: number;
  nom: string;
}

function Disque() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();
  const { confirmer, dialogue } = useConfirmation();
  const { version, recharger, executer } = useGestionListe();

  const vue = (VUES.find((v) => v.cle === params.get("vue"))?.cle ||
    "dossier") as VueDisque;
  const dossier = Number(params.get("dossier")) || null;
  const corbeille = vue === "corbeille";

  const [saisie, setSaisie] = useState(params.get("q") || "");
  const [q, setQ] = useState(saisie);
  const [type, setType] = useState("all");
  const [tri, setTri] = useState("nom:asc");
  const [grille, setGrille] = useState(true);
  const [page, setPage] = useState(1);
  const [contenu, setContenu] = useState<ContenuDisque | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [choisis, setChoisis] = useState<string[]>([]);
  const [menu, setMenu] = useState<string | null>(null);
  const [detail, setDetail] = useState<FichierDisque | null>(null);
  const [nomDemande, setNomDemande] = useState<{
    titre: string;
    nom: string;
    bouton: string;
    valider: (nom: string) => Promise<unknown>;
    succes: string;
  } | null>(null);
  const [aDeplacer, setADeplacer] = useState<string[] | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const [depot, setDepot] = useState(false);
  const [envoi, setEnvoi] = useState<Envoi | null>(null);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const glisses = useRef<string[]>([]);
  const champ = useRef<HTMLInputElement>(null);
  const demande = useRef(0);

  useEffect(() => {
    setGrille(localStorage.getItem(CLE_AFFICHAGE) !== "liste");
    getAllCategories()
      .then((r) => setCategories(r.categories || []))
      .catch(() => setCategories([]));
  }, []);

  const afficher = (enGrille: boolean) => {
    setGrille(enGrille);
    localStorage.setItem(CLE_AFFICHAGE, enGrille ? "grille" : "liste");
  };

  // Changer d'emplacement repart de la première page, sans sélection.
  useEffect(() => {
    setPage(1);
    setChoisis([]);
    setContenu(null);
  }, [vue, dossier]);

  useEffect(() => {
    const texte = saisie.trim();
    if (texte === q) return;
    const t = setTimeout(() => {
      setQ(texte);
      setPage(1);
      setChoisis([]);
    }, 300);
    return () => clearTimeout(t);
  }, [saisie, q]);

  const charger = useCallback(async () => {
    const numero = ++demande.current;
    const [cle, ordre] = tri.split(":");
    try {
      const reponse = await explorerDisque({
        vue,
        dossier,
        q: q || undefined,
        type: type === "all" ? undefined : type,
        // Les récents restent dans l'ordre des dates.
        ...(vue === "recents" ? {} : { tri: cle, ordre }),
        page,
        limit: PAR_PAGE,
      });
      if (numero !== demande.current) return;
      if (page > reponse.pages) {
        setPage(reponse.pages);
        return;
      }
      setContenu(reponse);
      setErreur(null);
    } catch (error: any) {
      if (numero === demande.current) setErreur(error.message);
    }
  }, [vue, dossier, q, type, tri, page]);

  useEffect(() => {
    charger();
  }, [charger, version]);

  const aller = (vers: { vue?: VueDisque; dossier?: number | null }) => {
    const recherche = new URLSearchParams();
    if (vers.vue && vers.vue !== "dossier") recherche.set("vue", vers.vue);
    if (vers.dossier) recherche.set("dossier", String(vers.dossier));
    setSaisie("");
    setQ("");
    const texte = recherche.toString();
    router.push(`/admin/files${texte ? `?${texte}` : ""}`, { scroll: false });
  };

  const dossiers = contenu?.dossiers || [];
  const fichiers = contenu?.fichiers || [];
  const toutes = [...dossiers.map(cleDossier), ...fichiers.map(cleFichier)];

  const basculer = (cle: string) =>
    setChoisis((c) =>
      c.includes(cle) ? c.filter((x) => x !== cle) : [...c, cle],
    );

  // Une action sur un élément sélectionné porte sur toute la sélection.
  const cibles = (cle: string) => (choisis.includes(cle) ? choisis : [cle]);

  const agir = async (action: () => Promise<string>) => {
    const ok = await executer(async () => {
      toast({ title: await action() });
    });
    if (ok) setChoisis([]);
    return ok;
  };

  const deplacer = (cles: string[], destination: number | null) => {
    const selection = decoder(cles);
    if (destination && selection.dossiers.includes(destination)) {
      return Promise.resolve(false);
    }
    return agir(() => deplacerElements(selection, destination));
  };

  const jeter = (cles: string[]) => agir(() => mettreCorbeille(decoder(cles)));

  const supprimer = async (cles: string[] | null) => {
    const ok = await confirmer({
      titre: cles ? "Supprimer définitivement ?" : "Vider la corbeille ?",
      texte:
        "Les fichiers seront effacés du serveur. Cette action ne peut pas être annulée.",
      action: cles ? "Supprimer" : "Vider la corbeille",
    });
    if (ok) {
      agir(() => supprimerElements(cles ? decoder(cles) : { tout: true }));
    }
  };

  const importer = async (liste: File[]) => {
    if (!liste.length) return;
    const destination = vue === "dossier" ? dossier : null;
    const echecs: string[] = [];
    for (let i = 0; i < liste.length; i += 1) {
      const f = liste[i];
      const etape = { fait: i, total: liste.length, nom: f.name };
      setEnvoi({ ...etape, part: 0 });
      try {
        await envoyerFichier(f, destination, (part) =>
          setEnvoi({ ...etape, part }),
        );
      } catch (error: any) {
        echecs.push(`${f.name} : ${error.message}`);
      }
    }
    setEnvoi(null);
    const reussis = liste.length - echecs.length;
    if (reussis) {
      toast({
        title: `${reussis} fichier${reussis > 1 ? "s importés" : " importé"}`,
      });
    }
    if (echecs.length) {
      toast({
        variant: "destructive",
        title: `${echecs.length} fichier${echecs.length > 1 ? "s refusés" : " refusé"}`,
        description: echecs.slice(0, 3).join(" "),
      });
    }
    recharger();
  };

  const actionsDe = (
    cle: string,
    d?: DossierDisque,
    f?: FichierDisque,
  ): ActionElement[] => {
    const plusieurs = cibles(cle).length > 1;
    if (corbeille) {
      return [
        {
          label: "Restaurer",
          icone: RotateCcw,
          onSelect: () => agir(() => restaurerElements(decoder(cibles(cle)))),
        },
        ...(user?.role === "admin"
          ? [
              {
                label: "Supprimer définitivement",
                icone: Trash2,
                danger: true,
                separe: true,
                onSelect: () => supprimer(cibles(cle)),
              },
            ]
          : []),
      ];
    }
    const liste: ActionElement[] = [];
    if (d && !plusieurs) {
      liste.push(
        {
          label: "Ouvrir",
          icone: FolderOpen,
          onSelect: () => aller({ dossier: d.idDossier }),
        },
        {
          label: "Renommer",
          icone: Pencil,
          onSelect: () =>
            setNomDemande({
              titre: "Renommer le dossier",
              nom: d.nom,
              bouton: "Renommer",
              valider: (nom) => renommerDossier(d.idDossier, nom),
              succes: "Dossier renommé",
            }),
        },
      );
    }
    if (f && !plusieurs) {
      liste.push(
        {
          label: "Aperçu et réglages",
          icone: Eye,
          onSelect: () => setDetail(f),
        },
        {
          label: "Télécharger",
          icone: Download,
          onSelect: () => {
            window.location.href = getAdminFileDownloadUrl(f.idFichier, 0);
          },
        },
        {
          label: "Renommer",
          icone: Pencil,
          onSelect: () =>
            setNomDemande({
              titre: "Renommer le fichier",
              nom: f.nomReference,
              bouton: "Renommer",
              valider: (nom) => modifierFichier(f.idFichier, { nom }),
              succes: "Fichier renommé",
            }),
        },
        {
          label: f.favori ? "Retirer des favoris" : "Ajouter aux favoris",
          icone: f.favori ? StarOff : Star,
          onSelect: () =>
            executer(() =>
              modifierFichier(f.idFichier, { favori: !f.favori }),
            ),
        },
        {
          label: "Dupliquer",
          icone: Copy,
          onSelect: () => agir(() => dupliquerFichiers([f.idFichier])),
        },
      );
    }
    liste.push(
      {
        label: "Déplacer",
        icone: FolderInput,
        separe: !plusieurs,
        onSelect: () => setADeplacer(cibles(cle)),
      },
      {
        label: "Mettre à la corbeille",
        icone: Trash2,
        danger: true,
        onSelect: () => jeter(cibles(cle)),
      },
    );
    return liste;
  };

  // Raccourcis habituels d'un explorateur de fichiers.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [role=dialog], [role=menu]")) return;
      if (e.key === "Escape" && choisis.length) setChoisis([]);
      if (e.key === "Delete" && choisis.length && !corbeille) jeter(choisis);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setChoisis(toutes);
      }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  });

  const contientFichiers = (e: React.DragEvent) =>
    e.dataTransfer.types.includes("Files") && !glisses.current.length;

  const exclusDeplacement = useMemo(
    () => decoder(aDeplacer || []).dossiers,
    [aDeplacer],
  );

  const element = (cle: string, d?: DossierDisque, f?: FichierDisque) => (
    <ElementDisque
      key={cle}
      dossier={d}
      fichier={f}
      grille={grille}
      choisi={choisis.includes(cle)}
      selection={choisis.length > 0}
      onChoisir={() => basculer(cle)}
      onOuvrir={() => {
        if (corbeille) basculer(cle);
        else if (d) aller({ dossier: d.idDossier });
        else if (f) setDetail(f);
      }}
      actions={actionsDe(cle, d, f)}
      menuOuvert={menu === cle}
      onMenu={(o) => setMenu(o ? cle : null)}
      deplacable={!corbeille}
      onGlisser={() => {
        glisses.current = cibles(cle);
      }}
      onDeposer={
        d && !corbeille
          ? () => {
              const cles = glisses.current;
              glisses.current = [];
              if (cles.length) deplacer(cles, d.idDossier);
            }
          : undefined
      }
      survole={survol === cle}
      onSurvol={(s) => setSurvol(s ? cle : null)}
    />
  );

  const classeListe = grille
    ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-5"
    : "overflow-hidden rounded-2xl border bg-card";

  const chemin = [
    { idDossier: null as number | null, nom: "Mon disque" },
    ...(contenu?.chemin || []),
  ];

  return (
    <div className="space-y-6" onDragEnd={() => (glisses.current = [])}>
      <EnTetePage
        titre="Fichiers"
        description="Rangez les documents dans des dossiers, puis publiez ceux que le public peut consulter."
      >
        <BoutonExport rapport="fichiers" />
        <Button
          variant="outline"
          className="bg-card"
          onClick={() =>
            setNomDemande({
              titre: "Nouveau dossier",
              nom: "Nouveau dossier",
              bouton: "Créer",
              valider: (nom) =>
                creerDossier(nom, vue === "dossier" ? dossier : null),
              succes: "Dossier créé",
            })
          }
        >
          <FolderPlus className="mr-2 h-4 w-4" aria-hidden />
          Nouveau dossier
        </Button>
        <Button onClick={() => champ.current?.click()} disabled={!!envoi}>
          <Upload className="mr-2 h-4 w-4" aria-hidden />
          Importer
        </Button>
        <input
          ref={champ}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            importer(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </EnTetePage>
      <CartesStats section="fichiers" version={version} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[13rem_1fr]">
        <nav
          aria-label="Emplacements"
          className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0"
        >
          {VUES.map(({ cle, label, icone: Icone }) => (
            <button
              key={cle}
              type="button"
              aria-current={vue === cle ? "page" : undefined}
              onClick={() => aller({ vue: cle })}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                vue === cle
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icone className="h-4 w-4" aria-hidden />
              {label}
            </button>
          ))}
          <Link
            href="/admin/files/new"
            className="flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:mt-4"
          >
            Publier une ressource complète
          </Link>
        </nav>

        <section
          aria-label="Contenu"
          className="relative min-w-0 space-y-4"
          onDragOver={(e) => {
            if (!contientFichiers(e) || corbeille) return;
            e.preventDefault();
            setDepot(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDepot(false);
            }
          }}
          onDrop={(e) => {
            if (!contientFichiers(e) || corbeille) return;
            e.preventDefault();
            setDepot(false);
            importer(Array.from(e.dataTransfer.files));
          }}
        >
          <div className="flex flex-col gap-2 xl:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Rechercher un fichier"
                placeholder="Rechercher dans tout le disque…"
                className="bg-card pl-9"
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  className="flex-1 bg-card sm:w-40"
                  aria-label="Type de fichier"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map(([v, label]) => (
                    <SelectItem key={v} value={v}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {vue !== "recents" && (
                <Select value={tri} onValueChange={setTri}>
                  <SelectTrigger
                    className="flex-1 bg-card sm:w-36"
                    aria-label="Trier"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRIS.map(([v, label]) => (
                      <SelectItem key={v} value={v}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <div
                role="group"
                aria-label="Affichage"
                className="flex rounded-lg border bg-card p-0.5"
              >
                <Button
                  size="sm"
                  variant={grille ? "secondary" : "ghost"}
                  aria-pressed={grille}
                  aria-label="Grille"
                  onClick={() => afficher(true)}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={grille ? "ghost" : "secondary"}
                  aria-pressed={!grille}
                  aria-label="Liste"
                  onClick={() => afficher(false)}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {choisis.length > 0 ? (
            <div
              role="toolbar"
              aria-label="Actions sur la sélection"
              className="sticky top-20 z-20 flex flex-wrap items-center gap-1 rounded-2xl border border-primary/40 bg-card p-2"
            >
              <Button
                variant="ghost"
                size="icon"
                aria-label="Annuler la sélection"
                onClick={() => setChoisis([])}
              >
                <X className="h-4 w-4" />
              </Button>
              <span className="mr-auto text-sm font-medium" aria-live="polite">
                {choisis.length} sélectionné{choisis.length > 1 ? "s" : ""}
              </span>
              {choisis.length < toutes.length && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setChoisis(toutes)}
                >
                  Tout choisir
                </Button>
              )}
              {corbeille ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      agir(() => restaurerElements(decoder(choisis)))
                    }
                  >
                    <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                    Restaurer
                  </Button>
                  {user?.role === "admin" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => supprimer(choisis)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                      Supprimer
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setADeplacer(choisis)}
                  >
                    <FolderInput className="mr-2 h-4 w-4" aria-hidden />
                    Déplacer
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => jeter(choisis)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                    Corbeille
                  </Button>
                </>
              )}
            </div>
          ) : vue === "dossier" && !q ? (
            <nav aria-label="Chemin" className="flex min-h-10 items-center">
              <ol className="flex flex-wrap items-center gap-0.5 text-sm">
                {chemin.map((c, i) => {
                  const dernier = i === chemin.length - 1;
                  const cle = `chemin-${c.idDossier ?? "racine"}`;
                  return (
                    <li key={cle} className="flex items-center gap-0.5">
                      {i > 0 && (
                        <ChevronRight
                          className="h-4 w-4 text-muted-foreground"
                          aria-hidden
                        />
                      )}
                      <button
                        type="button"
                        aria-current={dernier ? "page" : undefined}
                        onClick={() => aller({ dossier: c.idDossier })}
                        onDragOver={(e) => {
                          if (dernier || !glisses.current.length) return;
                          e.preventDefault();
                          setSurvol(cle);
                        }}
                        onDragLeave={() => setSurvol(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setSurvol(null);
                          const cles = glisses.current;
                          glisses.current = [];
                          if (cles.length) deplacer(cles, c.idDossier);
                        }}
                        className={cn(
                          "min-h-9 max-w-48 truncate rounded-lg px-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          dernier ? "font-semibold" : "text-muted-foreground",
                          survol === cle && "bg-primary/10 text-primary",
                        )}
                      >
                        {c.nom}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          ) : (
            <div className="flex min-h-10 items-center justify-between">
              <h2 className="text-sm font-semibold">
                {q
                  ? `Résultats pour « ${q} »`
                  : VUES.find((v) => v.cle === vue)?.label}
              </h2>
              {corbeille && toutes.length > 0 && user?.role === "admin" && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => supprimer(null)}
                >
                  Vider la corbeille
                </Button>
              )}
            </div>
          )}

          {erreur ? (
            <EtatVide titre={erreur}>
              <Button variant="outline" onClick={charger}>
                Réessayer
              </Button>
            </EtatVide>
          ) : !contenu ? (
            <div
              aria-busy="true"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-2xl" />
              ))}
            </div>
          ) : !toutes.length ? (
            <EtatVide
              icone={corbeille ? Trash2 : FolderOpen}
              titre={q || type !== "all" ? "Aucun résultat" : VIDES[vue][0]}
              texte={
                q || type !== "all"
                  ? "Essayez un autre mot ou un autre type."
                  : VIDES[vue][1]
              }
            />
          ) : (
            <div className="space-y-4">
              {dossiers.length > 0 && (
                <ul className={classeListe}>
                  {dossiers.map((d) => element(cleDossier(d), d))}
                </ul>
              )}
              {fichiers.length > 0 && (
                <ul className={classeListe}>
                  {fichiers.map((f) => element(cleFichier(f), undefined, f))}
                </ul>
              )}
              {contenu.pages > 1 && (
                <PaginationAdmin
                  page={contenu.page}
                  pages={contenu.pages}
                  total={contenu.total}
                  parPage={PAR_PAGE}
                  onPage={setPage}
                />
              )}
            </div>
          )}

          {depot && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-primary bg-background/90">
              <p className="flex items-center gap-3 font-medium text-primary">
                <Upload className="h-6 w-6" aria-hidden />
                Déposez pour importer ici
              </p>
            </div>
          )}
        </section>
      </div>

      {envoi && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-50 rounded-2xl border bg-card p-4 shadow-lg sm:left-auto sm:right-6 sm:w-80"
        >
          <p className="flex items-center gap-2 text-sm font-medium">
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
            Import {envoi.fait + 1} sur {envoi.total}
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {envoi.nom}
          </p>
          <Progress
            className="mt-3"
            value={((envoi.fait + envoi.part) / envoi.total) * 100}
          />
        </div>
      )}

      <PanneauFichier
        fichier={detail}
        categories={categories}
        onClose={() => setDetail(null)}
        onChange={(f) => {
          setDetail(f);
          recharger();
        }}
      />
      <ModaleNom
        demande={nomDemande}
        onClose={() => setNomDemande(null)}
        onValider={(nom) =>
          executer(() => nomDemande!.valider(nom), nomDemande!.succes)
        }
      />
      <ModaleDeplacer
        ouvert={!!aDeplacer}
        nombre={aDeplacer?.length || 0}
        exclus={exclusDeplacement}
        onClose={() => setADeplacer(null)}
        onDeplacer={(destination) => deplacer(aDeplacer || [], destination)}
      />
      {dialogue}
    </div>
  );
}

export default function FichiersPage() {
  return (
    <Suspense>
      <Disque />
    </Suspense>
  );
}
