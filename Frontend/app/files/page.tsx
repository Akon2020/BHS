import type { Metadata } from "next";
import FilesListClient from "./files-list-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.fichiers, "/files");
}

export default function FilesPage() {
  return <FilesListClient />;
}
