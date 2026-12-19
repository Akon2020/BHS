"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { mediaUrl } from "@/lib/media";

interface HeroCarouselProps {
  images: { image: string; texte: string }[];
  /** Durée d'affichage de chaque image, en secondes. */
  duree: number;
  /** Assombrissement des images, en pourcentage, pour la lisibilité du titre. */
  assombrir: number;
}

export function HeroCarousel({ images, duree, assombrir }: HeroCarouselProps) {
  const slides = images
    .map((i) => ({ src: mediaUrl(i.image), alt: i.texte }))
    .filter((i): i is { src: string; alt: string } => Boolean(i.src));
  const nombre = slides.length;
  const luminosite =
    1 - Math.min(Math.max(Number(assombrir) || 0, 0), 90) / 100;
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  // Images déjà reçues : la suivante n'est demandée qu'après l'actuelle, pour
  // ménager les connexions lentes.
  const [recues, setRecues] = useState<number[]>([]);
  const suivante = (current + 1) % Math.max(nombre, 1);
  const suivanteRecue = recues.includes(suivante);

  const marquerRecue = (index: number) =>
    setRecues((r) => (r.includes(index) ? r : [...r, index]));

  const goTo = useCallback(
    (index: number) => {
      setCurrent((index + nombre) % Math.max(nombre, 1));
    },
    [nombre],
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  // Avance automatique, une fois l'image suivante reçue ; l'intervalle repart à
  // chaque changement pour laisser le temps de lecture complet.
  useEffect(() => {
    if (paused || nombre < 2 || !suivanteRecue) return;
    const id = setTimeout(
      () => {
        setCurrent((c) => (c + 1) % nombre);
      },
      Math.max(Number(duree) || 6, 2) * 1000,
    );
    return () => clearTimeout(id);
  }, [current, paused, nombre, duree, suivanteRecue]);

  return (
    <div
      className="absolute inset-0 z-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Images empilées, fondu enchaîné */}
      {slides.map(
        (slide, i) =>
          (i === current ||
            recues.includes(i) ||
            (i === suivante && recues.includes(current))) && (
            <Image
              key={i}
              src={slide.src}
              alt={slide.alt}
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              sizes="100vw"
              onLoad={() => marquerRecue(i)}
              // Une image introuvable ne doit pas arrêter le carrousel.
              onError={() => marquerRecue(i)}
              style={{ filter: `brightness(${luminosite})` }}
              className={`object-cover transition-opacity duration-1000 ease-in-out ${
                i === current ? "opacity-100" : "opacity-0"
              }`}
            />
          ),
      )}

      {nombre > 1 && (
        <>
          {/* Flèches précédent / suivant */}
          <button
            type="button"
            onClick={prev}
            aria-label="Image précédente"
            className="group absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Image suivante"
            className="group absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          {/* Points de navigation (retour à une image déjà passée) */}
          <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Aller à l'image ${i + 1}`}
                aria-current={i === current}
                className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  i === current
                    ? "w-8 bg-white"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
