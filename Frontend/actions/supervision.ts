import api from "@/lib/axios";
import type {
  ErreurSysteme,
  ReponsePaginee,
  SanteSysteme,
  StatistiquesVisites,
} from "@/types/admin";

const message = (error: any, defaut: string) =>
  new Error(error.response?.data?.message || defaut);

/** Signale une page vue ; renvoie `true` si le visiteur est banni. */
export const signalerVisite = async (visite: {
  chemin: string;
  titre: string;
  provenance: string;
}): Promise<boolean> => {
  try {
    await api.post("/api/supervision/visite", visite);
    return false;
  } catch (error: any) {
    return error.response?.data?.banni === true;
  }
};

export const getVisites = async (jours: number): Promise<StatistiquesVisites> => {
  try {
    const res = await api.get("/api/supervision/visites", { params: { jours } });
    return res.data;
  } catch (error: any) {
    throw message(error, "Erreur lors de la lecture des visites");
  }
};

export const getSante = async (minutes: number): Promise<SanteSysteme> => {
  try {
    const res = await api.get("/api/supervision/sante", { params: { minutes } });
    return res.data;
  } catch (error: any) {
    throw message(error, "Erreur lors de la lecture de l'état du système");
  }
};

export const getErreurs = async (params: {
  page: number;
  etat?: string;
  q?: string;
}): Promise<ReponsePaginee & { erreurs: ErreurSysteme[] }> => {
  try {
    const res = await api.get("/api/supervision/erreurs", { params });
    return res.data;
  } catch (error: any) {
    throw message(error, "Erreur lors de la lecture des erreurs");
  }
};

export const updateErreur = async (id: number, resolue: boolean) => {
  try {
    await api.patch(`/api/supervision/erreurs/${id}`, { resolue });
  } catch (error: any) {
    throw message(error, "Mise à jour impossible");
  }
};
