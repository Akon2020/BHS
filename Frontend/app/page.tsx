import type { Metadata } from "next";
import HomePage from "./home-client";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";
import { lireParametres } from "@/lib/parametres-serveur";
import { SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { identite, seo } = await lireParametres();
  const image = mediaUrl(seo.image);
  return {
    title: seo.titre,
    description: seo.description,
    alternates: { canonical: "/" },
    openGraph: {
      title: seo.titre,
      description: seo.description,
      url: "/",
      siteName: identite.nom,
      type: "website",
      ...(image && { images: [image] }),
    },
  };
}

export default async function Page() {
  const { identite, contact, reseaux, seo } = await lireParametres();
  const logo = mediaUrl(identite.logo) || LOGO_DEFAUT;
  const organisation = {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: `${identite.nom}, ${identite.slogan}`,
    alternateName: identite.nom,
    url: SITE_URL,
    logo: logo.startsWith("http") ? logo : `${SITE_URL}${logo}`,
    description: seo.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: contact.adresse,
      addressCountry: "CD",
    },
    email: contact.email,
    telephone: contact.telephone.replace(/[^+\d]/g, ""),
    sameAs: Object.values(reseaux).filter(Boolean),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organisation).replace(/</g, "\\u003c"),
        }}
      />
      <HomePage />
    </>
  );
}
