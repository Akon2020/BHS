import type { MetadataRoute } from "next";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";
import { lireParametres } from "@/lib/parametres-serveur";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { identite, seo, apparence } = await lireParametres();
  const src = mediaUrl(identite.logo) || LOGO_DEFAUT;
  return {
    name: `${identite.nom}, ${identite.slogan}`,
    short_name: identite.nom,
    description: seo.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: apparence.couleurClair || "#8B1538",
    lang: "fr",
    icons: [
      { src, sizes: "any" },
      { src, sizes: "512x512", purpose: "maskable" },
    ],
  };
}
