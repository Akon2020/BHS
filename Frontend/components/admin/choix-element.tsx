"use client";

import { useEffect, useState } from "react";
import { ChevronsUpDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { lister, type RessourceListe } from "@/actions/admin";

export interface ElementChoisi {
  id: number;
  titre: string;
  detail?: string;
}

interface ChoixElementProps {
  ressource: RessourceListe;
  /** Filtres envoyés avec la recherche. */
  fixes?: Record<string, string>;
  lire: (ligne: any) => ElementChoisi;
  onChoisir: (element: ElementChoisi) => void;
  /** Éléments déjà choisis, retirés des propositions. */
  exclus?: number[];
  /** Texte du bouton : élément choisi ou invitation. */
  libelle: string;
  placeholder?: string;
  id?: string;
}

/** Liste déroulante avec recherche dans une liste de l'administration. */
export function ChoixElement({
  ressource,
  fixes,
  lire,
  onChoisir,
  exclus = [],
  libelle,
  placeholder = "Rechercher…",
  id,
}: ChoixElementProps) {
  const [ouvert, setOuvert] = useState(false);
  const [q, setQ] = useState("");
  const [resultats, setResultats] = useState<ElementChoisi[] | null>(null);
  const cleFixes = JSON.stringify(fixes || {});

  useEffect(() => {
    if (!ouvert) return;
    let actif = true;
    const t = setTimeout(
      () => {
        lister<any>(ressource, {
          page: 1,
          limit: 20,
          q: q.trim() || undefined,
          ...JSON.parse(cleFixes),
        })
          .then((r) => actif && setResultats(r.lignes.map(lire)))
          .catch(() => actif && setResultats([]));
      },
      q ? 250 : 0,
    );
    return () => {
      actif = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, q, ressource, cleFixes]);

  const proposes = (resultats || []).filter((r) => !exclus.includes(r.id));

  return (
    <Popover open={ouvert} onOpenChange={setOuvert} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={ouvert}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">{libelle}</span>
          <ChevronsUpDown
            className="ml-2 h-4 w-4 shrink-0 opacity-50"
            aria-hidden
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-64 p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={q}
            onValueChange={setQ}
            placeholder={placeholder}
          />
          <CommandList>
            {!resultats ? (
              <div className="flex justify-center py-6">
                <Loader2
                  className="h-5 w-5 animate-spin text-muted-foreground"
                  aria-label="Chargement"
                />
              </div>
            ) : (
              <CommandEmpty>Aucun résultat</CommandEmpty>
            )}
            <CommandGroup>
              {proposes.map((r) => (
                <CommandItem
                  key={r.id}
                  value={String(r.id)}
                  onSelect={() => {
                    onChoisir(r);
                    setOuvert(false);
                    setQ("");
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{r.titre}</span>
                    {r.detail && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {r.detail}
                      </span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
