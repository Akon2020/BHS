import type { Metadata } from "next";
import GalerieListeClient from "./galerie-liste-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.galerie, "/galerie");
}

export default function GaleriePage() {
  return <GalerieListeClient />;
}
