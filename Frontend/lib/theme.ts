import type { ParametresSite } from "./parametres";

const HEX = /^#[0-9a-f]{6}$/i;

/** Blanc ou presque noir, selon ce qui se lit le mieux sur la couleur. */
export const couleurTexte = (hex: string): string => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#ffffff" : "#17131a";
};

const variables = (hex: string) =>
  ["primary", "ring", "chart-1", "sidebar-primary", "sidebar-ring"]
    .map((v) => `--${v}:${hex};`)
    .join("") +
  `--primary-foreground:${couleurTexte(hex)};--sidebar-primary-foreground:${couleurTexte(hex)};`;

/** Feuille de style générée depuis les réglages d'apparence. */
export const styleTheme = (a: ParametresSite["apparence"]): string => {
  const arrondi = Math.min(Math.max(Number(a.arrondi) || 0, 0), 24);
  const clair = HEX.test(a.couleurClair) ? variables(a.couleurClair) : "";
  const sombre = HEX.test(a.couleurSombre)
    ? variables(a.couleurSombre)
    : clair
      ? `--primary:color-mix(in oklch, ${a.couleurClair} 78%, white);--ring:var(--primary);--chart-1:var(--primary);`
      : "";
  // `html` renforce la priorité face à la feuille de style principale.
  return [
    `html:root{--radius:${arrondi}px;${clair}}`,
    sombre && `html.dark{${sombre}}`,
  ]
    .filter(Boolean)
    .join("");
};
