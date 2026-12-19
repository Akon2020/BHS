/** Date du jour à Bukavu (UTC+2), au format AAAA-MM-JJ, comme dans l'API. */
export const aujourdhuiBukavu = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lubumbashi" }).format(
    new Date(),
  );

const deux = (n: number) => String(n).padStart(2, "0");

/** Date locale au format AAAA-MM-JJ. */
export const versIso = (d: Date): string =>
  `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;

/** Date AAAA-MM-JJ lue comme une date locale, sans décalage de fuseau. */
export const depuisIso = (iso: string): Date => {
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  return new Date(a, m - 1, j);
};

export const ajouterJours = (iso: string, n: number): string => {
  const d = depuisIso(iso);
  d.setDate(d.getDate() + n);
  return versIso(d);
};

/** Lundi de la semaine contenant la date. */
export const lundiDe = (iso: string): string =>
  ajouterJours(iso, -((depuisIso(iso).getDay() + 6) % 7));

export const MOIS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
