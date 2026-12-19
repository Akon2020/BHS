"use client";

import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
  Globe,
  Images,
  MoreVertical,
  Star,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { urlApercu } from "@/actions/disque";
import { formatDateCourte, formatTaille } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { DossierDisque, FichierDisque } from "@/types/admin";

const mimeDe = (f: FichierDisque) => f.fichiers?.[0]?.typeMime || "";

const ICONES: [RegExp, LucideIcon, string][] = [
  [/^image\//, FileImage, "text-emerald-600 dark:text-emerald-400"],
  [/^video\//, FileVideo, "text-violet-600 dark:text-violet-400"],
  [/^audio\//, FileAudio, "text-amber-600 dark:text-amber-400"],
  [/pdf/, FileText, "text-red-600 dark:text-red-400"],
  [/excel|spreadsheet|csv/, FileSpreadsheet, "text-green-700 dark:text-green-400"],
  [/word|text|presentation|powerpoint|opendocument/, FileText, "text-sky-600 dark:text-sky-400"],
  [/zip|rar|7z|tar/, FileArchive, "text-stone-600 dark:text-stone-400"],
];

export function IconeFichier({
  fichier,
  className,
}: {
  fichier: FichierDisque;
  className?: string;
}) {
  const [, Icone, couleur] = ICONES.find(([motif]) =>
    motif.test(mimeDe(fichier)),
  ) || [null, File, "text-muted-foreground"];
  return <Icone className={cn(couleur, className)} aria-hidden />;
}

export interface ActionElement {
  label: string;
  icone: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  /** Trait de séparation au-dessus de l'action. */
  separe?: boolean;
}

interface ElementDisqueProps {
  dossier?: DossierDisque;
  fichier?: FichierDisque;
  grille: boolean;
  choisi: boolean;
  /** Un élément est déjà sélectionné : les cases restent visibles. */
  selection: boolean;
  onChoisir: () => void;
  onOuvrir: () => void;
  actions: ActionElement[];
  menuOuvert: boolean;
  onMenu: (ouvert: boolean) => void;
  /** Glisser pour déplacer, et dépôt sur un dossier. */
  deplacable: boolean;
  onGlisser: () => void;
  onDeposer?: () => void;
  survole: boolean;
  onSurvol: (survole: boolean) => void;
}

/** Un dossier ou un fichier, en tuile ou en ligne. */
export function ElementDisque({
  dossier,
  fichier,
  grille,
  choisi,
  selection,
  onChoisir,
  onOuvrir,
  actions,
  menuOuvert,
  onMenu,
  deplacable,
  onGlisser,
  onDeposer,
  survole,
  onSurvol,
}: ElementDisqueProps) {
  const nom = dossier?.nom || fichier?.nomReference || "";
  const image = fichier && mimeDe(fichier).startsWith("image/");
  const publie = fichier?.statut === "publie";
  const detail = dossier
    ? `${dossier.nombreElements} élément${dossier.nombreElements > 1 ? "s" : ""}`
    : formatTaille(fichier?.tailleTotale);

  const proprietes = {
    draggable: deplacable,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", nom);
      onGlisser();
    },
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      onMenu(true);
    },
    ...(onDeposer && {
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        onSurvol(true);
      },
      onDragLeave: () => onSurvol(false),
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onSurvol(false);
        onDeposer();
      },
    }),
  };

  const coche = (
    <Checkbox
      checked={choisi}
      onCheckedChange={onChoisir}
      aria-label={`Sélectionner ${nom}`}
      className={cn(
        "bg-background transition-opacity",
        !selection &&
          !choisi &&
          "sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100",
      )}
    />
  );

  const menu = (
    <DropdownMenu open={menuOuvert} onOpenChange={onMenu}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          aria-label={`Actions pour ${nom}`}
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {actions.map((a) => (
          <div key={a.label}>
            {a.separe && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onSelect={a.onSelect}
              className={cn(a.danger && "text-destructive focus:text-destructive")}
            >
              <a.icone className="mr-2 h-4 w-4" aria-hidden />
              {a.label}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const marques = (
    <>
      {fichier?.favori && (
        <Star
          className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
          aria-label="Favori"
        />
      )}
      {publie && (
        <Globe
          className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-label="Publié sur le site"
        />
      )}
    </>
  );

  const etat = cn(
    "group relative transition-colors",
    choisi && "border-primary bg-primary/5",
    survole && "border-primary bg-primary/10 ring-2 ring-primary",
  );

  if (!grille) {
    return (
      <li
        {...proprietes}
        className={cn(
          "flex items-center gap-3 border-b px-3 py-1.5 last:border-b-0 hover:bg-muted/50",
          etat,
        )}
      >
        {coche}
        <button
          type="button"
          onClick={onOuvrir}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {dossier ? (
            <Folder
              className="h-5 w-5 shrink-0 fill-primary/15 text-primary"
              aria-hidden
            />
          ) : (
            <IconeFichier fichier={fichier!} className="h-5 w-5 shrink-0" />
          )}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate font-medium">{nom}</span>
              {marques}
            </span>
            <span className="block text-xs text-muted-foreground md:hidden">
              {detail}
            </span>
          </span>
          <span className="hidden w-28 shrink-0 text-sm text-muted-foreground md:block">
            {detail}
          </span>
          <span className="hidden w-32 shrink-0 text-sm text-muted-foreground lg:block">
            {formatDateCourte((dossier || fichier)?.updatedAt)}
          </span>
        </button>
        {menu}
      </li>
    );
  }

  return (
    <li
      {...proprietes}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card hover:border-primary/40",
        etat,
      )}
    >
      <div className="absolute left-3 top-3 z-10">{coche}</div>
      <button
        type="button"
        onClick={onOuvrir}
        aria-label={`Ouvrir ${nom}`}
        className={cn(
          "relative flex items-center justify-center overflow-hidden bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          dossier ? "h-24" : "aspect-[4/3]",
        )}
      >
        {dossier ? (
          <Folder
            className="h-12 w-12 fill-primary/15 text-primary"
            strokeWidth={1.5}
            aria-hidden
          />
        ) : image ? (
          // L'aperçu exige la session : next/image ne peut pas le charger.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={urlApercu(fichier.idFichier)}
            alt=""
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <IconeFichier fichier={fichier!} className="h-12 w-12" />
        )}
        {!!fichier && fichier.nombreFichiers > 1 && (
          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium">
            <Images className="h-3 w-3" aria-hidden />
            {fichier.nombreFichiers}
          </span>
        )}
      </button>
      <div className="flex items-center gap-1 py-2 pl-3 pr-1">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium" title={nom}>
              {nom}
            </span>
            {marques}
          </p>
          <p className="truncate text-xs text-muted-foreground">{detail}</p>
        </div>
        {menu}
      </div>
    </li>
  );
}
