"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldOff } from "lucide-react";
import { signalerVisite } from "@/actions/supervision";

const NON_SUIVIES = ["/admin", "/connexion", "/unsubscribe"];

/**
 * Compte les pages vues du site public (sans cookie) et affiche un écran
 * d'accès restreint aux visiteurs bannis.
 */
export function SuiviVisites() {
  const pathname = usePathname();
  const [banni, setBanni] = useState(false);

  useEffect(() => {
    if (NON_SUIVIES.some((p) => pathname.startsWith(p))) return;
    // Laisse le temps au titre de la nouvelle page d'être en place.
    const t = setTimeout(async () => {
      setBanni(
        await signalerVisite({
          chemin: pathname,
          titre: document.title,
          provenance: document.referrer,
        }),
      );
    }, 400);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!banni) return null;
  return (
    <div
      role="alertdialog"
      aria-labelledby="acces-restreint"
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background px-6 text-center"
    >
      <ShieldOff className="h-12 w-12 text-primary" aria-hidden />
      <h1 id="acces-restreint" className="mt-6 font-serif text-3xl font-bold">
        Accès restreint
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        L&apos;accès à ce site vous a été restreint. Si vous pensez qu&apos;il
        s&apos;agit d&apos;une erreur, contactez l&apos;équipe.
      </p>
    </div>
  );
}
