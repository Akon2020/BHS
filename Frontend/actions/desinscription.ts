import api from "@/lib/axios";

export interface EtatAbonnement {
  /** Adresse en partie masquée. */
  email: string;
  abonne: boolean;
}

/** État de l'abonnement, ou null si le lien n'est pas valable. */
export const getDesinscription = async (
  id: string,
  jeton: string,
): Promise<EtatAbonnement | null> => {
  try {
    const res = await api.get(`/api/abonnes/desinscription/${id}`, {
      params: { jeton },
    });
    return res.data;
  } catch (error: any) {
    if (error.response?.status === 404) return null;
    throw new Error("Votre abonnement n'a pas pu être chargé.");
  }
};

/** Désabonne, ou rétablit l'abonnement. */
export const changerAbonnement = async (
  id: string,
  jeton: string,
  retablir: boolean,
): Promise<EtatAbonnement> => {
  try {
    const res = await api.post(
      `/api/abonnes/desinscription/${id}`,
      { retablir },
      { params: { jeton } },
    );
    return res.data;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
        "Votre demande n'a pas pu être enregistrée. Réessayez dans un instant.",
    );
  }
};

/** Demande un nouveau lien de désinscription par email. */
export const demanderLienDesinscription = async (
  email: string,
): Promise<string> => {
  try {
    const res = await api.post("/api/abonnes/desinscription/lien", { email });
    return res.data.message;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message || "Le lien n'a pas pu être envoyé.",
    );
  }
};
