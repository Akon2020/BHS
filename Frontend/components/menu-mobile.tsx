"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Heart, Search, X } from "lucide-react";

import { LogoSite } from "@/components/logo-site";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useParametres } from "@/contexts/parametres-context";
import {
  getUserDisplayName,
  getUserInitials,
  type User as AuthUser,
} from "@/lib/auth";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

interface MenuMobileProps {
  ouvert: boolean;
  onOuvertChange: (ouvert: boolean) => void;
  liens: { name: string; href: string }[];
  pathname: string;
  utilisateur: AuthUser | null;
}

const PASTILLE =
  "h-12 w-full min-w-0 gap-2 rounded-full bg-transparent px-3 text-sm font-semibold";

/** Menu en plein écran, affiché tant que la navigation ne tient pas en ligne. */
export function MenuMobile({
  ouvert,
  onOuvertChange,
  liens,
  pathname,
  utilisateur,
}: MenuMobileProps) {
  const { navigation } = useParametres();
  const fermer = () => onOuvertChange(false);

  // Écran élargi ou tourné : la navigation en ligne reprend la main.
  useEffect(() => {
    const large = window.matchMedia("(min-width: 80rem)");
    const surChangement = () => large.matches && onOuvertChange(false);
    large.addEventListener("change", surChangement);
    return () => large.removeEventListener("change", surChangement);
  }, [onOuvertChange]);

  return (
    <DialogPrimitive.Root open={ouvert} onOpenChange={onOuvertChange}>
      <DialogPrimitive.Portal>
        {/* Empêche aussi la page de défiler derrière le menu. */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/80 xl:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-background px-5 duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none sm:px-7 xl:hidden"
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>

          <div className="flex shrink-0 items-center justify-between border-b py-2">
            <Link href="/" onClick={fermer}>
              <LogoSite />
            </Link>
            <DialogPrimitive.Close asChild>
              <Button
                variant="outline"
                size="icon"
                className="size-11 rounded-full bg-transparent"
                aria-label="Fermer le menu"
              >
                <X className="size-5" aria-hidden />
              </Button>
            </DialogPrimitive.Close>
          </div>

          <nav
            aria-label="Navigation principale"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            {/* Les lignes se partagent la hauteur ; au-delà, la liste défile. */}
            <ol className="flex min-h-full flex-col">
              {liens.map((lien, i) => {
                const actif = pathname === lien.href;
                return (
                  <li
                    key={lien.href + lien.name}
                    className="flex max-h-24 min-h-12 flex-1 border-b last:border-b-0"
                  >
                    <Link
                      href={lien.href}
                      onClick={fermer}
                      aria-current={actif ? "page" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-5 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        actif ? "text-primary" : "text-foreground",
                      )}
                    >
                      <span className="flex items-baseline gap-5">
                        <span
                          aria-hidden
                          className="w-5 font-mono text-xs tabular-nums text-muted-foreground"
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="font-serif text-[clamp(1.5rem,4.4dvh,2.75rem)] font-medium leading-none tracking-tight">
                          {lien.name}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="shrink-0 space-y-3 border-t pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            {navigation.boutonDon && (
              <Button
                asChild
                className="h-12 w-full gap-2 rounded-full text-sm font-semibold"
              >
                <Link href="/don" onClick={fermer}>
                  {navigation.texteDon}
                  <Heart className="size-4" aria-hidden />
                </Link>
              </Button>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Button asChild variant="outline" className={PASTILLE}>
                <Link href="/recherche" onClick={fermer}>
                  Rechercher
                  <Search className="size-4" aria-hidden />
                </Link>
              </Button>
              {utilisateur ? (
                <Button asChild variant="outline" className={PASTILLE}>
                  <Link href="/admin" onClick={fermer}>
                    <Avatar className="size-8 border-2 border-primary">
                      <AvatarImage
                        src={mediaUrl(utilisateur.avatar)}
                        alt={getUserDisplayName(utilisateur)}
                        className="object-cover"
                      />
                      <AvatarFallback className="text-[10px] font-semibold">
                        {getUserInitials(utilisateur)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="sm:hidden">Mon espace</span>
                    <span className="hidden sm:inline">
                      Espace administration
                    </span>
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" className={PASTILLE}>
                  <Link href="/connexion" onClick={fermer}>
                    Connexion
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
