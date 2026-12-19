import type { Metadata } from "next";
import { mediaUrl } from "./media";
import { lireParametres } from "./parametres-serveur";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://burningheartihs.org"
).replace(/\/$/, "");

/** Métadonnées d'une page publique, d'après les paramètres du site. */
export const metadonneesPage = async (
  page: { titre: string; texte?: string },
  chemin: string,
): Promise<Metadata> => {
  const { identite, seo } = await lireParametres();
  const titre = `${page.titre} | ${identite.nom}`;
  const description = (page.texte || seo.description).slice(0, 200);
  const image = mediaUrl(seo.image);
  return {
    title: titre,
    description,
    alternates: { canonical: chemin },
    openGraph: {
      title: titre,
      description,
      url: chemin,
      siteName: identite.nom,
      type: "website",
      ...(image && { images: [image] }),
    },
  };
};
