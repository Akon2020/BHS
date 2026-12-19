import api from "@/lib/axios";
import type {
  ApercuRapport,
  CarteStatistique,
  GroupeRecherche,
  RapportCatalogue,
} from "@/types/admin";

const erreur = (error: any, defaut: string) =>
  new Error(error.response?.data?.message || defaut);

export interface ParametresListe {
  page: number;
  limit: number;
  q?: string;
  [filtre: string]: string | number | undefined;
}

export interface PageListe<T> {
  lignes: T[];
  total: number;
  page: number;
  pages: number;
  /** Réponse complète, pour les informations propres à une liste. */
  brut: any;
}

// Adresse et nom du tableau renvoyé par chaque liste de l'API.
const RESSOURCES = {
  utilisateurs: ["/api/users", "usersInfo"],
  articles: ["/api/blogs", "blogs"],
  categories: ["/api/categories", "categories"],
  commentaires: ["/api/commentaires", "commentaires"],
  temoignages: ["/api/temoignages", "temoignages"],
  evenements: ["/api/evenements/admin", "events"],
  prieres: ["/api/prieres", "demandes"],
  galeries: ["/api/galeries", "galeries"],
  identites: ["/api/identites", "fichesIdentites"],
  equipe: ["/api/equipes", "equipes"],
  contacts: ["/api/contacts", "contactsInfo"],
  messagesEnvoyes: ["/api/messages", "messages"],
  newsletters: ["/api/newsletters", "data"],
  abonnes: ["/api/abonnes", "abonnes"],
  dons: ["/api/dons", "dons"],
  rendezVous: ["/api/agenda/rendez-vous", "rendezVous"],
  anniversaires: ["/api/anniversaires", "anniversaires"],
  connexions: ["/api/securite/connexions", "connexions"],
  bannissements: ["/api/securite/bannissements", "bannissements"],
  journal: ["/api/securite/journal", "journal"],
  erreurs: ["/api/supervision/erreurs", "erreurs"],
  disque: ["/api/disque", "fichiers"],
} as const;

export type RessourceListe = keyof typeof RESSOURCES;

/** Lit une page d'une liste de l'administration. */
export const lister = async <T>(
  ressource: RessourceListe,
  params: ParametresListe,
): Promise<PageListe<T>> => {
  const [url, cle] = RESSOURCES[ressource];
  try {
    const { data } = await api.get(url, { params });
    return {
      lignes: data[cle] || [],
      total: data.total ?? data.nombre ?? 0,
      page: data.page ?? 1,
      pages: data.pages ?? 1,
      brut: data,
    };
  } catch (error: any) {
    throw erreur(error, "La liste n'a pas pu être chargée");
  }
};

export const getStatistiques = async (
  section: string,
): Promise<CarteStatistique[]> => {
  try {
    const res = await api.get(`/api/statistiques/${section}`);
    return res.data.cartes;
  } catch (error: any) {
    throw erreur(error, "Les statistiques n'ont pas pu être chargées");
  }
};

export const rechercherAdmin = async (
  q: string,
  signal?: AbortSignal,
): Promise<GroupeRecherche[]> => {
  const res = await api.get("/api/recherche/admin", { params: { q }, signal });
  return res.data.groupes;
};

/* -------------------------------- Rapports -------------------------------- */

export interface PeriodeRapport {
  debut?: string;
  fin?: string;
}

export const getRapports = async (): Promise<RapportCatalogue[]> => {
  try {
    const res = await api.get("/api/rapports");
    return res.data.rapports;
  } catch (error: any) {
    throw erreur(error, "Les rapports n'ont pas pu être chargés");
  }
};

export const getApercuRapport = async (
  cle: string,
  periode: PeriodeRapport,
): Promise<ApercuRapport> => {
  try {
    const res = await api.get(`/api/rapports/${cle}`, { params: periode });
    return res.data;
  } catch (error: any) {
    throw erreur(error, "L'aperçu n'a pas pu être généré");
  }
};

/** Télécharge un rapport au format PDF ou Excel. */
export const telechargerRapport = async (
  cle: string,
  format: "pdf" | "xlsx",
  periode: PeriodeRapport = {},
): Promise<void> => {
  try {
    const res = await api.get(`/api/rapports/${cle}`, {
      params: { ...periode, format },
      responseType: "blob",
    });
    const url = URL.createObjectURL(res.data);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = `${cle.replace(/_/g, "-")}-${new Date().toISOString().slice(0, 10)}.${format}`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    throw new Error("Le fichier n'a pas pu être généré. Réessayez.");
  }
};
