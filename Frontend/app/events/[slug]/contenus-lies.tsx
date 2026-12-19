"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, FileText, Images } from "lucide-react";
import { getLiensPublics } from "@/actions/liens-evenement";
import { formatTaille, mediaUrl } from "@/lib/media";
import type { LiensEvenement } from "@/types/admin";

/** Albums, récits et comptes rendus publiés d'un événement. */
export function ContenusLies({ slug }: { slug: string }) {
  const [liens, setLiens] = useState<LiensEvenement | null>(null);

  useEffect(() => {
    getLiensPublics(slug)
      .then(setLiens)
      .catch(() => setLiens(null));
  }, [slug]);

  const vide =
    !liens ||
    !(liens.galeries.length + liens.articles.length + liens.documents.length);
  if (vide) return null;

  return (
    <section aria-labelledby="contenus-lies" className="mt-14 border-t pt-10">
      <h2 id="contenus-lies" className="font-serif text-2xl font-bold">
        Revivre cet événement
      </h2>

      {liens.galeries.length > 0 && (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {liens.galeries.map((g) => {
            const src = mediaUrl(g.imageCouverture);
            return (
              <li key={g.idGalerie}>
                <Link
                  href={`/galerie/${g.slug}`}
                  className="group relative block aspect-[16/10] overflow-hidden rounded-2xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {src && (
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  )}
                  <span className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <span className="flex items-center gap-1.5 text-xs">
                      <Images className="h-4 w-4" aria-hidden /> Album photo
                    </span>
                    <span className="mt-1 line-clamp-2 font-serif text-lg font-bold">
                      {g.titre}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ul className="mt-4 space-y-3">
        {liens.articles.map((a) => (
          <li key={`a${a.idBlog}`}>
            <LienContenu
              href={`/blog/${a.slug}`}
              icone={BookOpen}
              type="Récit"
              titre={a.titre}
              detail={a.extrait}
            />
          </li>
        ))}
        {liens.documents.map((d) => (
          <li key={`d${d.idFichier}`}>
            <LienContenu
              href={`/files/${d.slug}`}
              icone={FileText}
              type={d.lienEvenement === "recit" ? "Récit" : "Compte rendu"}
              titre={d.nomReference}
              detail={d.description || formatTaille(d.tailleTotale)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LienContenu({
  href,
  icone: Icone,
  type,
  titre,
  detail,
}: {
  href: string;
  icone: typeof FileText;
  type: string;
  titre: string;
  detail?: string | null;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-2xl border p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
        <Icone className="h-5 w-5 text-primary" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="text-xs text-muted-foreground">{type}</span>
        <span className="block font-medium group-hover:text-primary">
          {titre}
        </span>
        {detail && (
          <span className="line-clamp-2 text-sm text-muted-foreground">
            {detail}
          </span>
        )}
      </span>
    </Link>
  );
}
