"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, RotateCcw, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { lister, type PageListe, type RessourceListe } from "@/actions/admin";
import { EtatVide } from "@/components/admin/page-admin";
import { PaginationAdmin } from "@/components/admin/pagination-admin";
import { cn } from "@/lib/utils";

export interface Colonne<T> {
  titre: string;
  rendu: (ligne: T) => React.ReactNode;
  className?: string;
}

export interface Filtre {
  cle: string;
  /** Libellé de l'option « tout afficher ». */
  tous: string;
  options: { valeur: string; label: string }[];
  defaut?: string;
}

interface ListeAdminProps<T> {
  ressource: RessourceListe;
  cleLigne: (ligne: T) => string | number;
  /** Colonnes du tableau ; la première sert de titre sur mobile. */
  colonnes?: Colonne<T>[];
  /** Affichage en cartes, à la place du tableau. */
  carte?: (ligne: T) => React.ReactNode;
  classeGrille?: string;
  actions?: (ligne: T) => React.ReactNode;
  filtres?: Filtre[];
  /** Filtres imposés par l'écran. */
  fixes?: Record<string, string | undefined>;
  placeholder?: string;
  vide: {
    icone?: React.ComponentType<{ className?: string }>;
    titre: string;
    texte?: string;
    action?: React.ReactNode;
  };
  parPage?: number;
  tailles?: number[];
  /** Incrémenter cette valeur recharge la page courante. */
  version?: number;
  onDonnees?: (page: PageListe<T>) => void;
}

const TOUS = "all";

function Liste<T>({
  ressource,
  cleLigne,
  colonnes = [],
  carte,
  classeGrille = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3",
  actions,
  filtres = [],
  fixes,
  placeholder = "Rechercher…",
  vide,
  parPage: parPageInitial = 12,
  tailles,
  version = 0,
  onDonnees,
}: ListeAdminProps<T>) {
  const params = useSearchParams();
  const qInitial = params.get("q") || "";
  const [saisie, setSaisie] = useState(qInitial);
  const [q, setQ] = useState(qInitial);
  // Une recherche ouverte depuis Ctrl+K porte sur toute la liste.
  const [choix, setChoix] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      filtres.map((f) => [
        f.cle,
        qInitial ? TOUS : params.get(f.cle) || f.defaut || TOUS,
      ]),
    ),
  );
  const [page, setPage] = useState(1);
  const [parPage, setParPage] = useState(parPageInitial);
  const [donnees, setDonnees] = useState<PageListe<T> | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const demande = useRef(0);
  const surDonnees = useRef(onDonnees);
  surDonnees.current = onDonnees;

  // Nouvelle recherche rapide alors que l'écran est déjà affiché.
  useEffect(() => {
    if (!qInitial) return;
    setSaisie(qInitial);
    setQ(qInitial);
    setPage(1);
  }, [qInitial]);

  useEffect(() => {
    const texte = saisie.trim();
    if (texte === q) return;
    const t = setTimeout(() => {
      setQ(texte);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [saisie, q]);

  const cleFixes = JSON.stringify(fixes || {});
  const cleChoix = JSON.stringify(choix);

  const charger = useCallback(async () => {
    const numero = ++demande.current;
    setChargement(true);
    try {
      const actifs = Object.entries(
        JSON.parse(cleChoix) as Record<string, string>,
      ).filter(([, v]) => v !== TOUS);
      const reponse = await lister<T>(ressource, {
        page,
        limit: parPage,
        q: q || undefined,
        ...Object.fromEntries(actifs),
        ...JSON.parse(cleFixes),
      });
      // Une réponse plus ancienne ne remplace pas la dernière demandée.
      if (numero !== demande.current) return;
      if (page > reponse.pages) {
        setPage(reponse.pages);
        return;
      }
      setDonnees(reponse);
      setErreur(null);
      surDonnees.current?.(reponse);
    } catch (e: any) {
      if (numero === demande.current) setErreur(e.message);
    } finally {
      if (numero === demande.current) setChargement(false);
    }
  }, [ressource, page, parPage, q, cleChoix, cleFixes]);

  useEffect(() => {
    charger();
  }, [charger, version]);

  const filtree = Boolean(q) || Object.values(choix).some((v) => v !== TOUS);
  const effacer = () => {
    setSaisie("");
    setQ("");
    setPage(1);
    setChoix(Object.fromEntries(filtres.map((f) => [f.cle, TOUS])));
  };

  const lignes = donnees?.lignes || [];

  const contenu = () => {
    if (erreur) {
      return (
        <EtatVide icone={AlertCircle} titre={erreur}>
          <Button variant="outline" onClick={charger} className="gap-2">
            <RotateCcw className="h-4 w-4" aria-hidden />
            Réessayer
          </Button>
        </EtatVide>
      );
    }
    if (!donnees) {
      return (
        <div className={carte ? classeGrille : "space-y-2"} aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton
              key={i}
              className={cn("rounded-2xl", carte ? "h-44" : "h-14")}
            />
          ))}
        </div>
      );
    }
    if (!lignes.length && filtree) {
      return (
        <EtatVide
          icone={Search}
          titre="Aucun résultat"
          texte="Modifiez votre recherche ou effacez les filtres."
        >
          <Button variant="outline" onClick={effacer}>
            Effacer les filtres
          </Button>
        </EtatVide>
      );
    }
    if (!lignes.length) {
      return (
        <EtatVide icone={vide.icone} titre={vide.titre} texte={vide.texte}>
          {vide.action}
        </EtatVide>
      );
    }
    if (carte) {
      return (
        <ul className={classeGrille}>
          {lignes.map((l) => (
            <li key={cleLigne(l)} className="min-w-0">
              {carte(l)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <>
        <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {colonnes.map((c) => (
                  <TableHead key={c.titre} className={c.className}>
                    {c.titre}
                  </TableHead>
                ))}
                {actions && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lignes.map((l) => (
                <TableRow key={cleLigne(l)}>
                  {colonnes.map((c) => (
                    <TableCell
                      key={c.titre}
                      className={cn("whitespace-normal", c.className)}
                    >
                      {c.rendu(l)}
                    </TableCell>
                  ))}
                  {actions && (
                    <TableCell>
                      <div className="flex justify-end gap-1">{actions(l)}</div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Sur téléphone, chaque ligne devient une fiche. */}
        <ul className="space-y-3 md:hidden">
          {lignes.map((l) => (
            <li key={cleLigne(l)} className="rounded-2xl border bg-card p-4">
              {colonnes[0]?.rendu(l)}
              <dl className="mt-3 space-y-2 text-sm">
                {colonnes.slice(1).map((c) => (
                  <div
                    key={c.titre}
                    className="flex items-start justify-between gap-4"
                  >
                    <dt className="shrink-0 text-muted-foreground">
                      {c.titre}
                    </dt>
                    <dd className="min-w-0 break-words text-right">
                      {c.rendu(l)}
                    </dd>
                  </div>
                ))}
              </dl>
              {actions && (
                <div className="mt-3 flex flex-wrap justify-end gap-1 border-t pt-3">
                  {actions(l)}
                </div>
              )}
            </li>
          ))}
        </ul>
      </>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <div className="relative col-span-2 min-w-0 flex-1 sm:min-w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            className="bg-card pl-9"
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
          />
        </div>
        {filtres.map((f) => (
          <Select
            key={f.cle}
            value={choix[f.cle] ?? TOUS}
            onValueChange={(v) => {
              setChoix((c) => ({ ...c, [f.cle]: v }));
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label={f.tous}
              className="w-full bg-card sm:w-auto sm:min-w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TOUS}>{f.tous}</SelectItem>
              {f.options.map((o) => (
                <SelectItem key={o.valeur} value={o.valeur}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        {filtree && (
          <Button variant="ghost" onClick={effacer} className="gap-2">
            <X className="h-4 w-4" aria-hidden />
            Effacer
          </Button>
        )}
      </div>

      <div
        aria-busy={chargement}
        className={cn(
          "transition-opacity",
          chargement && donnees && "pointer-events-none opacity-60",
        )}
      >
        {contenu()}
      </div>

      {donnees && !erreur && (
        <PaginationAdmin
          page={donnees.page}
          pages={donnees.pages}
          total={donnees.total}
          parPage={parPage}
          tailles={tailles}
          onPage={setPage}
          onParPage={(n) => {
            setParPage(n);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

/** Liste paginée par l'API, avec recherche, filtres et rendu mobile. */
export function ListeAdmin<T>(props: ListeAdminProps<T>) {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-2xl" />}>
      <Liste {...props} />
    </Suspense>
  );
}
