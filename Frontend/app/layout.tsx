import type React from "react";
import type { Metadata } from "next";
import { Inter, Crimson_Pro } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { ParametresProvider } from "@/contexts/parametres-context";
import { ThemeProvider } from "@/contexts/theme-context";
import { SuiviVisites } from "@/components/suivi-visites";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as NotificationsSonner } from "@/components/ui/sonner";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";
import { lireParametres } from "@/lib/parametres-serveur";
import { SITE_URL } from "@/lib/seo";
import { styleTheme } from "@/lib/theme";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  variable: "--font-serif",
});

export async function generateMetadata(): Promise<Metadata> {
  const { identite, seo } = await lireParametres();
  const logo = mediaUrl(identite.logo) || LOGO_DEFAUT;
  return {
    metadataBase: new URL(SITE_URL),
    title: seo.titre,
    description: seo.description,
    keywords: seo.motsCles,
    icons: { icon: logo, apple: logo },
  };
}

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#8B1538" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const parametres = await lireParametres();
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <style
          dangerouslySetInnerHTML={{ __html: styleTheme(parametres.apparence) }}
        />
      </head>
      <body
        className={`${inter.variable} ${crimsonPro.variable} font-sans antialiased`}
      >
        <ParametresProvider valeurs={parametres}>
          <ThemeProvider defaut={parametres.apparence.theme}>
            <SuiviVisites />
            <main className="min-h-screen">{children}</main>
            <Toaster />
            <NotificationsSonner />
          </ThemeProvider>
        </ParametresProvider>
        <Analytics />
      </body>
    </html>
  );
}
