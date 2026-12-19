import type { Metadata } from "next";
import EventsListClient from "./events-list-client";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await lireParametres();
  return metadonneesPage(pages.evenements, "/events");
}

export default function EventsPage() {
  return <EventsListClient />;
}
