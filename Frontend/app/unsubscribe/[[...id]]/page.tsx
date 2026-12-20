import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { lireParametres } from "@/lib/parametres-serveur";
import { Desinscription } from "./desinscription";

interface PageProps {
  // Sans identifiant : lien commun des emails groupés (anniversaires).
  params: Promise<{ id?: string[] }>;
  searchParams: Promise<{ jeton?: string | string[] }>;
}

export const generateMetadata = async (): Promise<Metadata> => {
  const { identite } = await lireParametres();
  return {
    title: `Désinscription | ${identite.nom}`,
    robots: { index: false, follow: false },
    // Le lien est personnel : ne pas le transmettre aux sites visités ensuite.
    referrer: "no-referrer",
  };
};

export default async function DesinscriptionPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { jeton } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <Desinscription
          id={id?.[0] ?? ""}
          jeton={typeof jeton === "string" ? jeton : ""}
        />
      </main>
      <Footer />
    </div>
  );
}
