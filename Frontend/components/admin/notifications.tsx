"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  getMesNotifications,
  marquerNotificationLue,
  marquerNotificationsLues,
  type NotificationAdmin,
} from "@/actions/notification";
import { cn } from "@/lib/utils";

const LIENS: Record<string, string> = {
  priere: "/admin/prieres",
  temoignage: "/admin/temoignages",
  anniversaire: "/admin/anniversaires",
  rendezvous: "/admin/agenda",
  blog: "/admin/blog",
  evenement: "/admin/events",
  tache: "/admin/taches",
};

const ilYa = (date: string) => {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 1440) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / 1440), "day");
};

/** Cloche de l'en-tête : notifications du compte, relues chaque minute. */
export function Notifications() {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [nonLues, setNonLues] = useState(0);
  const [liste, setListe] = useState<NotificationAdmin[]>([]);

  const charger = useCallback(async () => {
    try {
      const r = await getMesNotifications();
      setNonLues(r.nonLues);
      setListe(r.notifications);
    } catch {
      // Sans réponse, l'affichage précédent reste en place.
    }
  }, []);

  useEffect(() => {
    charger();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") charger();
    }, 60000);
    return () => clearInterval(t);
  }, [charger]);

  const ouvrir = async (n: NotificationAdmin) => {
    setOuvert(false);
    const lien = n.donnees?.type && LIENS[n.donnees.type];
    if (lien) router.push(lien);
    if (!n.lu) {
      await marquerNotificationLue(n.idNotification).catch(() => {});
      charger();
    }
  };

  return (
    <Popover
      open={ouvert}
      onOpenChange={(o) => {
        setOuvert(o);
        if (o) charger();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-full"
          aria-label={
            nonLues
              ? `Notifications, ${nonLues} non lue${nonLues > 1 ? "s" : ""}`
              : "Notifications"
          }
        >
          <Bell className="h-5 w-5" />
          {nonLues > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold tabular-nums text-primary-foreground">
              {nonLues > 99 ? "99+" : nonLues}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-semibold">Notifications</p>
          {nonLues > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await marquerNotificationsLues().catch(() => {});
                charger();
              }}
            >
              Tout marquer comme lu
            </Button>
          )}
        </div>
        {liste.length ? (
          <ul className="max-h-[60vh] overflow-y-auto p-1">
            {liste.map((n) => (
              <li key={n.idNotification}>
                <button
                  type="button"
                  onClick={() => ouvrir(n)}
                  className="flex w-full gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      n.lu ? "bg-transparent" : "bg-primary",
                    )}
                  >
                    {!n.lu && <span className="sr-only">Non lue</span>}
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block text-sm", !n.lu && "font-medium")}>
                      {n.titre}
                    </span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      {n.corps}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {ilYa(n.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Aucune notification pour l&apos;instant.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
