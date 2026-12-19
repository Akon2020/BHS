"use client";

import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { useParametres } from "@/contexts/parametres-context";

/** Adresse, téléphone, email, horaires et carte saisis dans les paramètres. */
export function InfosContact() {
  const { contact } = useParametres();
  // Seules les cartes Google intégrables sont affichées.
  const carte = contact.carte.startsWith("https://www.google.com/maps/embed")
    ? contact.carte
    : null;

  const lignes = [
    contact.adresse && {
      icone: MapPin,
      titre: "Adresse",
      contenu: contact.adresse,
    },
    contact.telephone && {
      icone: Phone,
      titre: "Téléphone",
      contenu: (
        <a
          href={`tel:${contact.telephone.replace(/[^+\d]/g, "")}`}
          className="text-primary hover:underline"
        >
          {contact.telephone}
        </a>
      ),
    },
    contact.email && {
      icone: Mail,
      titre: "Email",
      contenu: (
        <a
          href={`mailto:${contact.email}`}
          className="break-words text-primary hover:underline"
        >
          {contact.email}
        </a>
      ),
    },
    contact.horaires.length > 0 && {
      icone: Clock,
      titre: "Horaires d'ouverture",
      contenu: (
        <dl className="space-y-1">
          {contact.horaires.map((h) => (
            <div key={h.jour} className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-foreground">{h.jour} :</dt>
              <dd>{h.heures}</dd>
            </div>
          ))}
        </dl>
      ),
    },
  ].filter((l) => !!l);

  return (
    <div className="space-y-8">
      <ul className="space-y-6">
        {lignes.map(({ icone: Icone, titre, contenu }) => (
          <li key={titre} className="flex gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Icone className="h-5 w-5 text-primary" aria-hidden />
            </div>
            <div className="min-w-0">
              <h3 className="font-medium">{titre}</h3>
              <div className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {contenu}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {carte && (
        <div className="aspect-video overflow-hidden rounded-2xl border bg-muted">
          <iframe
            src={carte}
            className="h-full w-full border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Plan d'accès"
          />
        </div>
      )}
    </div>
  );
}
