// Toutes les dates métier suivent l'heure de Bukavu (UTC+2).
export const FUSEAU = "Africa/Lubumbashi";

/** Date du jour à Bukavu, au format AAAA-MM-JJ. */
export const aujourdhui = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU }).format(date);

/** Ajoute des jours à une date AAAA-MM-JJ. */
export const ajouterJours = (iso, jours) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
};

export const ecartJours = (de, a) =>
  Math.round(
    (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86400000,
  );

/** Lundi et dimanche de la semaine contenant la date. */
export const bornesSemaine = (iso) => {
  const jour = (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
  const debut = ajouterJours(iso, -jour);
  return { debut, fin: ajouterJours(debut, 6) };
};

const deux = (n) => String(n).padStart(2, "0");

/** Date d'un jour et d'un mois dans une année (29 février ramené au 28). */
export const dateAnnuelle = (annee, mois, jour) => {
  const dernier = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  return `${annee}-${deux(mois)}-${deux(Math.min(jour, dernier))}`;
};

/** Prochaine occurrence annuelle à partir d'aujourd'hui (incluse). */
export const prochaineOccurrence = (mois, jour, depuis = aujourdhui()) => {
  const annee = Number(depuis.slice(0, 4));
  const cetteAnnee = dateAnnuelle(annee, mois, jour);
  return cetteAnnee >= depuis ? cetteAnnee : dateAnnuelle(annee + 1, mois, jour);
};

/** Début du jour à Bukavu, pour comparer avec des colonnes DATETIME. */
export const debutJour = (iso) => new Date(`${iso}T00:00:00+02:00`);
