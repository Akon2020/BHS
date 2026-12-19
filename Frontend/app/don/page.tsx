import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { EnTetePublic } from "@/components/en-tete-public";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { lireParametres } from "@/lib/parametres-serveur";
import { metadonneesPage } from "@/lib/seo";
import { DonationClient } from "./donation-client";

export async function generateMetadata(): Promise<Metadata> {
  const { don } = await lireParametres();
  return metadonneesPage(don, "/don");
}

export default async function DonationPage() {
  const { don } = await lireParametres();
  return (
    <div className="flex flex-col">
      <Header />
      <EnTetePublic titre={don.titre} texte={don.texte} icone={Heart} />
      <div className="mx-auto w-full max-w-4xl px-4 pb-16 lg:px-8">
        <DonationClient />
        {don.remerciement && (
          <p className="mt-10 rounded-2xl bg-primary/5 p-6 text-center text-sm leading-relaxed">
            {don.remerciement}
          </p>
        )}
      </div>
      <Footer />
    </div>
  );
}
