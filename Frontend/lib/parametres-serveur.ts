import { construireParametres, type ParametresSite } from "./parametres";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

/**
 * Réglages du site, côté serveur. Si l'API ne répond pas, le site s'affiche
 * avec ses contenus d'origine.
 */
export const lireParametres = async (): Promise<ParametresSite> => {
  if (!API_BASE_URL) return construireParametres();
  try {
    const res = await fetch(`${API_BASE_URL}/api/parametres/public`, {
      next: { revalidate: 60, tags: ["parametres"] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return construireParametres();
    const data = await res.json();
    return construireParametres(data?.parametres);
  } catch {
    return construireParametres();
  }
};
