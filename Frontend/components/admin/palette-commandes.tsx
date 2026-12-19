"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Loader2, Plus, Search } from "lucide-react";

import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { rechercherAdmin } from "@/actions/admin";
import { iconeAdmin } from "@/components/admin/icones";
import { useAuth } from "@/hooks/useAuth";
import { NAVIGATION_ADMIN } from "@/lib/navigation-admin";
import { hasAccessToPage } from "@/lib/permissions";
import type { GroupeRecherche } from "@/types/admin";

const CREATIONS = [
  { label: "Nouvel article", href: "/admin/blog/new" },
  { label: "Nouvel événement", href: "/admin/events/new" },
  { label: "Nouvel album", href: "/admin/galerie/nouveau" },
  { label: "Nouvel anniversaire", href: "/admin/anniversaires?ajouter=1" },
  { label: "Nouvelle newsletter", href: "/admin/newsletter/new" },
  { label: "Écrire un message", href: "/admin/contact/new" },
];

const normaliser = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

interface PaletteCommandesProps {
  ouverte: boolean;
  onOuvrir: (ouverte: boolean) => void;
}

/**
 * Recherche de l'administration (Ctrl+K) : pages, créations rapides et
 * contenus de toutes les sections accessibles au compte.
 */
export function PaletteCommandes({ ouverte, onOuvrir }: PaletteCommandesProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [groupes, setGroupes] = useState<GroupeRecherche[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOuvrir(!ouverte);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ouverte, onOuvrir]);

  const texte = q.trim();

  useEffect(() => {
    if (!ouverte || texte.length < 2) {
      setGroupes([]);
      setChargement(false);
      return;
    }
    const annulation = new AbortController();
    setChargement(true);
    const t = setTimeout(async () => {
      try {
        setGroupes(await rechercherAdmin(texte, annulation.signal));
        setErreur(false);
      } catch {
        if (annulation.signal.aborted) return;
        setGroupes([]);
        setErreur(true);
      }
      setChargement(false);
    }, 250);
    return () => {
      clearTimeout(t);
      annulation.abort();
    };
  }, [texte, ouverte]);

  const { pages, creations } = useMemo(() => {
    const permis = (href: string) =>
      !!user && hasAccessToPage(user.role, href.split("?")[0]);
    const correspond = (...mots: (string | undefined)[]) =>
      !texte || normaliser(mots.join(" ")).includes(normaliser(texte));
    return {
      pages: NAVIGATION_ADMIN.flatMap((g) => g.liens).filter(
        (l) => permis(l.href) && correspond(l.label, l.motsCles),
      ),
      creations: CREATIONS.filter((c) => permis(c.href) && correspond(c.label)),
    };
  }, [texte, user]);

  const ouvrir = (href: string) => {
    onOuvrir(false);
    setQ("");
    router.push(href);
  };

  const rien =
    texte.length >= 2 &&
    !chargement &&
    !groupes.length &&
    !pages.length &&
    !creations.length;

  return (
    <CommandDialog
      open={ouverte}
      onOpenChange={(o) => {
        onOuvrir(o);
        if (!o) setQ("");
      }}
      title="Rechercher dans l'administration"
      description="Tapez pour chercher une page ou un contenu, puis Entrée pour l'ouvrir."
      className="top-[12vh] translate-y-0 sm:max-w-2xl"
      filtrer={false}
    >
      <CommandInput
        value={q}
        onValueChange={setQ}
        placeholder="Chercher une personne, un article, une page…"
      />
      <CommandList className="max-h-[60vh] pb-2">
        {chargement && !groupes.length && (
          <p className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Recherche en cours…
          </p>
        )}
        {erreur && (
          <p role="alert" className="px-4 py-3 text-sm text-destructive">
            La recherche a échoué. Vérifiez votre connexion et réessayez.
          </p>
        )}
        {rien && !erreur && (
          <div className="flex flex-col items-center px-4 py-10 text-center text-sm text-muted-foreground">
            <Search className="mb-3 h-8 w-8 opacity-40" aria-hidden />
            Aucun résultat pour « {texte} ».
          </div>
        )}

        {groupes.map((g) => {
          const Icone = iconeAdmin(g.icone);
          return (
            <CommandGroup key={g.libelle} heading={g.libelle}>
              {g.resultats.map((r, i) => (
                <CommandItem
                  key={`${r.lien}-${i}`}
                  value={`${g.libelle}-${i}-${r.lien}`}
                  onSelect={() => ouvrir(r.lien)}
                >
                  <Icone className="text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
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
          );
        })}

        {pages.length > 0 && (
          <CommandGroup heading="Pages">
            {pages.map((l) => (
              <CommandItem
                key={l.href}
                value={`page-${l.href}`}
                onSelect={() => ouvrir(l.href)}
              >
                <l.icone className="text-muted-foreground" aria-hidden />
                {l.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {creations.length > 0 && (
          <CommandGroup heading="Créer">
            {creations.map((c) => (
              <CommandItem
                key={c.href}
                value={`creer-${c.href}`}
                onSelect={() => ouvrir(c.href)}
              >
                <Plus className="text-muted-foreground" aria-hidden />
                {c.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
      <div className="hidden items-center gap-4 border-t px-4 py-2.5 text-xs text-muted-foreground sm:flex">
        <span className="flex items-center gap-1.5">
          <CornerDownLeft className="h-3.5 w-3.5" aria-hidden /> ouvrir
        </span>
        <span>↑ ↓ parcourir</span>
        <span>Échap fermer</span>
      </div>
    </CommandDialog>
  );
}
