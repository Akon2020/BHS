"use client";

import Image from "next/image";

import { useParametres } from "@/contexts/parametres-context";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Répartit le nom sur deux lignes : « Burning / Heart ». */
const enDeuxLignes = (nom: string) => {
  const mots = nom.trim().split(/\s+/);
  const milieu = Math.ceil(mots.length / 2);
  return [mots.slice(0, milieu).join(" "), mots.slice(milieu).join(" ")];
};

interface EmblemeSiteProps {
  /** Hauteur de l'image (classe Tailwind) ; la largeur suit ses proportions. */
  className?: string;
  priority?: boolean;
}

/**
 * Logo choisi dans les paramètres, sinon l'emblème d'origine : sans son texte,
 * illisible en petit, et avec une version claire pour le thème sombre.
 */
export function EmblemeSite({ className = "h-14", priority }: EmblemeSiteProps) {
  const { identite } = useParametres();
  const logo = mediaUrl(identite.logo);
  const classes = cn("w-auto max-w-none shrink-0 object-contain", className);

  if (logo) {
    return (
      <Image
        src={logo}
        alt=""
        width={160}
        height={160}
        priority={priority}
        className={classes}
      />
    );
  }
  return (
    <>
      <Image
        src="/images/embleme.png"
        alt=""
        width={600}
        height={482}
        sizes="120px"
        priority={priority}
        className={cn(classes, "dark:hidden")}
      />
      <Image
        src="/images/embleme-sombre.png"
        alt=""
        width={600}
        height={482}
        sizes="120px"
        priority={priority}
        className={cn(classes, "hidden dark:block")}
      />
    </>
  );
}

/** Emblème et nom du site, pour les barres de navigation. */
export function LogoSite({ className, priority }: EmblemeSiteProps) {
  const { identite } = useParametres();
  const [haut, bas] = enDeuxLignes(identite.nom);
  return (
    <span className="flex items-center gap-2.5">
      <EmblemeSite className={className} priority={priority} />
      <span className="whitespace-nowrap font-serif text-lg font-bold leading-[1.05] tracking-tight text-foreground">
        {haut}
        {bas && (
          <>
            {" "}
            <br />
            {bas}
          </>
        )}
      </span>
    </span>
  );
}
