const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

/**
 * URL affichable d'une image : fichier de l'API (`uploads/...`), image du site
 * (`/images/...`) ou adresse complète. Les images d'attente générées par un
 * service externe sont ignorées.
 */
export const mediaUrl = (chemin?: string | null): string | undefined => {
  if (!chemin || chemin.includes("placehold.co")) return undefined;
  if (chemin.startsWith("http") || chemin.startsWith("/images/")) return chemin;
  if (!API_BASE_URL) return undefined;
  return `${API_BASE_URL}/${chemin.replace(/^\/+/, "")}`;
};

/** Taille lisible : « 2,4 Mo ». */
export const formatTaille = (octets?: number | string | null): string => {
  let valeur = Number(octets || 0);
  const unites = ["o", "Ko", "Mo", "Go", "To"];
  let i = 0;
  while (valeur >= 1024 && i < unites.length - 1) {
    valeur /= 1024;
    i += 1;
  }
  return `${valeur.toLocaleString("fr-FR", { maximumFractionDigits: valeur < 10 && i ? 1 : 0 })} ${unites[i]}`;
};

/** Date courte FR : « 2 nov. 2026 ». */
export const formatDateCourte = (date?: string | null): string =>
  date
    ? new Date(date).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

/** Date longue FR à partir d'un `YYYY-MM-DD` (sans décalage de fuseau). */
export const formatDateLongue = (dateIso?: string | null): string => {
  if (!dateIso) return "";
  const [y, m, d] = dateIso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

/** Date et heure courtes FR : « 2 nov. 2026, 14:05 ». */
export const formatDateHeure = (date?: string | null): string =>
  date
    ? new Date(date).toLocaleString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
