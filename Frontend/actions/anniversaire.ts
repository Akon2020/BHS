import api from "@/lib/axios";
import type {
  Anniversaire,
  GroupeAnniversaire,
  GetAnniversairesResponse,
} from "@/types/user";

export const getAnniversaires =
  async (): Promise<GetAnniversairesResponse> => {
    const res = await api.get<GetAnniversairesResponse>("/api/anniversaires");
    return res.data;
  };

export type AnniversaireBody = Pick<
  Anniversaire,
  | "nom"
  | "jour"
  | "mois"
  | "annee"
  | "email"
  | "note"
  | "groupe"
  | "type"
  | "typeAutre"
  | "afficherPublic"
  | "delaiRappelJours"
  | "actif"
>;

/** Groupes proposés, définis dans les paramètres. */
export const getGroupesAnniversaire = async (): Promise<GroupeAnniversaire[]> => {
  const res = await api.get("/api/parametres/listes");
  return res.data.listes.groupesAnniversaire;
};

export const createAnniversaire = async (
  payload: AnniversaireBody,
): Promise<Anniversaire> => {
  try {
    const res = await api.post<{ message: string; data: Anniversaire }>(
      "/api/anniversaires",
      payload,
    );
    return res.data.data;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
        "Erreur lors de la création de l'anniversaire",
    );
  }
};

export const updateAnniversaire = async (
  id: number,
  payload: Partial<AnniversaireBody>,
): Promise<Anniversaire> => {
  try {
    const res = await api.put<{ message: string; data: Anniversaire }>(
      `/api/anniversaires/${id}`,
      payload,
    );
    return res.data.data;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
        "Erreur lors de la mise à jour de l'anniversaire",
    );
  }
};

export const deleteAnniversaire = async (id: number): Promise<string> => {
  try {
    const res = await api.delete<{ message: string }>(
      `/api/anniversaires/${id}`,
    );
    return res.data.message;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
        "Erreur lors de la suppression de l'anniversaire",
    );
  }
};

export const declencherVerificationAnniversaires = async (): Promise<string> => {
  try {
    const res = await api.post<{ message: string }>(
      "/api/anniversaires/verifier",
    );
    return res.data.message;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message || "Erreur lors de la vérification",
    );
  }
};
