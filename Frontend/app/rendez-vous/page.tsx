import type { Metadata } from "next";
import RdvClient from "./rdv-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.rendezvous, "/rendez-vous");
}

export default function RendezVousPage() {
  return <RdvClient />;
}
