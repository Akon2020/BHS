"use client";

import { useEffect, useState } from "react";
import { Quote } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getTemoignagesPublic } from "@/actions/temoignage";
import { useParametres } from "@/contexts/parametres-context";
import { mediaUrl } from "@/lib/media";
import type { Temoignage } from "@/types/user";

const PAR_PAGE = 10;

const initiales = (nom: string) =>
  nom
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function ListeTemoignages() {
  const { identite } = useParametres();
  const [temoignages, setTemoignages] = useState<Temoignage[] | null>(null);
  const [visibles, setVisibles] = useState(PAR_PAGE);

  useEffect(() => {
    getTemoignagesPublic()
      .then((r) => setTemoignages(r.temoignages || []))
      .catch(() => setTemoignages([]));
  }, []);

  if (!temoignages) {
    return (
      <div className="space-y-4" aria-busy="true">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!temoignages.length) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center">
        <Quote className="h-10 w-10 text-primary/50" aria-hidden />
        <p className="mt-4 font-serif text-xl font-semibold">
          Soyez le premier à témoigner
        </p>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Votre expérience avec {identite.nom} peut encourager quelqu&apos;un.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-5">
        {temoignages.slice(0, visibles).map((t) => (
          <li
            key={t.idTemoignage}
            className="rounded-2xl border bg-card p-6 shadow-sm sm:p-7"
          >
            <blockquote className="whitespace-pre-line break-words font-serif text-lg leading-relaxed">
              « {t.contenu} »
            </blockquote>
            <div className="mt-5 flex items-center gap-3">
              <Avatar className="h-11 w-11 border">
                <AvatarImage
                  src={mediaUrl(t.photo)}
                  alt=""
                  className="object-cover"
                />
                <AvatarFallback>{initiales(t.auteur)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold">{t.auteur}</p>
                {t.fonction && (
                  <p className="text-sm text-muted-foreground">{t.fonction}</p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {visibles < temoignages.length && (
        <div className="mt-8 text-center">
          <Button
            variant="outline"
            onClick={() => setVisibles((v) => v + PAR_PAGE)}
          >
            Voir plus de témoignages
          </Button>
        </div>
      )}
    </>
  );
}
