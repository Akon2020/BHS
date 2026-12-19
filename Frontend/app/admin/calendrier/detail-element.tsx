"use client";

import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";

import { AddToCalendar } from "@/components/add-to-calendar";
import { BadgeStatut, Pastille } from "@/components/admin/badge-statut";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { sanitizeHtml } from "@/lib/html";
import { formatDateLongue } from "@/lib/media";
import { TYPES, type ElementCalendrier } from "./elements";

interface DetailElementProps {
  element: ElementCalendrier | null;
  /** L'utilisateur peut-il modifier cet élément ? */
  modifiable: boolean;
  onClose: () => void;
  onModifier: () => void;
  onSupprimer: () => void;
}

export function DetailElement({
  element: el,
  modifiable,
  onClose,
  onModifier,
  onSupprimer,
}: DetailElementProps) {
  const heures = [el?.heureDebut, el?.heureFin]
    .filter(Boolean)
    .map((h) => h!.slice(0, 5))
    .join(" à ");
  const personnelle = el?.entree?.visibilite === "personnel";

  return (
    <Dialog open={!!el} onOpenChange={(o) => !o && onClose()}>
      {/* En-tête et actions fixes ; seule la description défile. */}
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-6 pb-4 pt-6 text-left">
          <DialogTitle className="pr-6 leading-snug">{el?.titre}</DialogTitle>
          {el && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Pastille ton={TYPES[el.type].ton}>
                {TYPES[el.type].label.replace(/s$/, "")}
              </Pastille>
              {el.statut && <BadgeStatut statut={el.statut} />}
              {el.entree && (
                <Pastille>
                  {personnelle ? (
                    <Lock className="h-3 w-3" aria-hidden />
                  ) : (
                    <Users className="h-3 w-3" aria-hidden />
                  )}
                  {personnelle
                    ? "Personnel"
                    : `Partagé par ${el.entree.createur?.nomComplet || "l'équipe"}`}
                </Pastille>
              )}
            </div>
          )}
        </DialogHeader>
        {el && (
          <>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2 first-letter:uppercase">
                  <Clock
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  {formatDateLongue(el.date)}
                  {heures ? `, ${heures}` : ""}
                </p>
                {el.lieu && (
                  <p className="flex items-center gap-2">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    {el.lieu}
                  </p>
                )}
              </div>
              {el.description &&
                (el.html ? (
                  <div
                    className="prose-description break-words text-sm leading-relaxed text-muted-foreground"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(el.description),
                    }}
                  />
                ) : (
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                    {el.description}
                  </p>
                ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-6 py-4">
              <div className="flex gap-2">
                {el.lien && (
                  <Button asChild variant="outline">
                    <Link href={el.lien}>
                      <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
                      Ouvrir
                    </Link>
                  </Button>
                )}
                {modifiable && (
                  <>
                    <Button variant="outline" onClick={onModifier}>
                      <Pencil className="mr-2 h-4 w-4" aria-hidden />
                      Modifier
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={onSupprimer}
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
              <AddToCalendar item={el.ics} variant="default" />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
