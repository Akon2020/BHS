import api from "@/lib/axios";
import { actualiserSite } from "@/actions/site";

type Valeurs = Record<string, any>;

const erreur = (error: any, defaut: string) =>
  new Error(error.response?.data?.message || defaut);

/** Réglages modifiés du site, et réglages réservés à l'administration. */
export const getParametresAdmin = async (): Promise<{
  parametres: Record<string, Valeurs>;
  prives: Record<string, Valeurs>;
}> => {
  try {
    const res = await api.get("/api/parametres");
    return res.data;
  } catch (error: any) {
    throw erreur(error, "Les paramètres n'ont pas pu être chargés");
  }
};

export const updateParametres = async (
  section: string,
  valeurs: Valeurs,
): Promise<Valeurs> => {
  try {
    const res = await api.put(`/api/parametres/${section}`, { valeurs });
    await actualiserSite();
    return res.data.valeurs;
  } catch (error: any) {
    throw erreur(error, "Les paramètres n'ont pas pu être enregistrés");
  }
};

/** Rétablit les valeurs d'origine d'une section. */
export const reinitialiserParametres = async (
  section: string,
): Promise<Valeurs> => {
  try {
    const res = await api.delete(`/api/parametres/${section}`);
    await actualiserSite();
    return res.data.valeurs;
  } catch (error: any) {
    throw erreur(error, "Les valeurs d'origine n'ont pas pu être rétablies");
  }
};

/** Envoie une image du site et renvoie son chemin. */
export const envoyerImageSite = async (image: File): Promise<string> => {
  const donnees = new FormData();
  donnees.append("site", image);
  try {
    const res = await api.post("/api/parametres/image", donnees, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.chemin;
  } catch (error: any) {
    throw erreur(error, "L'image n'a pas pu être envoyée");
  }
};

export const testerEmail = async (): Promise<string> => {
  try {
    const res = await api.post("/api/parametres/email/test");
    return res.data.message;
  } catch (error: any) {
    throw erreur(error, "L'email de test n'a pas pu être envoyé");
  }
};
