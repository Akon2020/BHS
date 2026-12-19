import api from "@/lib/axios";
import type { LiensEvenement } from "@/types/admin";

const erreur = (error: any, defaut: string) =>
  new Error(error.response?.data?.message || defaut);

/** Contenus publiés liés à un événement (page publique). */
export const getLiensPublics = async (slug: string): Promise<LiensEvenement> => {
  try {
    const res = await api.get(
      `/api/evenements/slug/${encodeURIComponent(slug)}/liens`,
    );
    return res.data;
  } catch (error: any) {
    throw erreur(error, "Erreur lors de la lecture des contenus liés");
  }
};

export const getLiensEvenement = async (id: number): Promise<LiensEvenement> => {
  try {
    const res = await api.get(`/api/evenements/${id}/liens`);
    return res.data;
  } catch (error: any) {
    throw erreur(error, "Erreur lors de la lecture des contenus liés");
  }
};

/** Remplace les contenus liés. Une liste absente n'est pas modifiée. */
export const updateLiensEvenement = async (
  id: number,
  liens: {
    galeries?: number[];
    articles?: number[];
    recits?: number[];
    comptesRendus?: number[];
  },
): Promise<LiensEvenement> => {
  try {
    const res = await api.put(`/api/evenements/${id}/liens`, liens);
    return res.data;
  } catch (error: any) {
    throw erreur(error, "Les contenus liés n'ont pas pu être enregistrés");
  }
};
