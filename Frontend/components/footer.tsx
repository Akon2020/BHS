"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { NewsletterSubscribeForm } from "@/components/newsletter-subscribe-form";
import { IconeReseau, RESEAUX } from "@/components/reseaux";
import { useParametres } from "@/contexts/parametres-context";
import { mediaUrl } from "@/lib/media";
import { LOGO_DEFAUT } from "@/lib/parametres";

const lienTelephone = (numero: string) => `tel:${numero.replace(/[^+\d]/g, "")}`;

export function Footer() {
  const { identite, contact, reseaux, navigation } = useParametres();
  const actifs = RESEAUX.filter((r) => reseaux[r.cle]);

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center">
              <Image
                src={mediaUrl(identite.logo) || LOGO_DEFAUT}
                alt={identite.nom}
                width={100}
                height={100}
                className="h-16 w-auto"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {identite.presentation}
            </p>
            {actifs.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {actifs.map((r) => (
                  <li key={r.cle}>
                    <a
                      href={reseaux[r.cle]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={r.nom}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <IconeReseau cle={r.cle} className="h-5 w-5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold">Liens rapides</h3>
            <ul className="mt-4 space-y-3">
              {navigation.liensPied
                .filter((l) => l.visible)
                .map((l) => (
                  <li key={l.lien + l.nom}>
                    <Link
                      href={l.lien}
                      className="text-sm text-muted-foreground hover:text-foreground"
                    >
                      {l.nom}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {contact.adresse && (
                <li className="flex items-start gap-2">
                  <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <span>{contact.adresse}</span>
                </li>
              )}
              {contact.telephone && (
                <li className="flex items-center gap-2">
                  <Phone className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <a
                    href={lienTelephone(contact.telephone)}
                    className="transition-colors hover:text-primary hover:underline"
                  >
                    {contact.telephone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-center gap-2">
                  <Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <a
                    href={`mailto:${contact.email}`}
                    className="min-w-0 break-words transition-colors hover:text-primary hover:underline"
                  >
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Newsletter</h3>
            <p className="mt-4 text-sm text-muted-foreground">
              Inscrivez-vous pour recevoir nos dernières nouvelles et
              événements.
            </p>
            <NewsletterSubscribeForm variant="footer" />
          </div>
        </div>

        <div className="mt-10 border-t pt-8 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {identite.nom}. {identite.droits}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
            {[
              ["Mentions légales", "/mentions-legales"],
              ["Politique de confidentialité", "/confidentialite"],
              ["Administration", "/admin"],
            ].map(([nom, lien]) => (
              <Link
                key={lien}
                href={lien}
                className="text-muted-foreground hover:text-foreground"
              >
                {nom}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
