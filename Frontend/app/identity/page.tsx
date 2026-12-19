import type { Metadata } from "next";
import IdentityClient from "./identity-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.identite, "/identity");
}

export default function IdentityPage() {
  return <IdentityClient />;
}
