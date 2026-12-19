import { ImageResponse } from "next/og";
import { lireParametres } from "@/lib/parametres-serveur";
import { couleurTexte } from "@/lib/theme";

export const alt = "Burning Heart, Pèlerins avec le Christ";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const { identite, apparence } = await lireParametres();
  const couleur = /^#[0-9a-f]{6}$/i.test(apparence.couleurClair)
    ? apparence.couleurClair
    : "#8B1538";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: couleur,
          color: couleurTexte(couleur),
          fontFamily: "sans-serif",
          padding: "80px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 84,
            fontWeight: 700,
            letterSpacing: "-2px",
            lineHeight: 1.05,
          }}
        >
          {identite.nom}
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 38,
            opacity: 0.92,
          }}
        >
          {identite.slogan}
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 26,
            opacity: 0.8,
            maxWidth: 820,
          }}
        >
          Apostolat de spiritualité ignatienne : blog, événements et
          accompagnement
        </div>
      </div>
    ),
    { ...size },
  );
}
