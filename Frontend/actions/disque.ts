import api from "@/lib/axios";
import type {
  ContenuDisque,
  DossierDisque,
  FichierDisque,
  VueDisque,
} from "@/types/admin";

const erreur = (error: any, defaut: string) =>
  new Error(error.response?.data?.message || defaut);

export interface SelectionDisque {
  dossiers: number[];
  fichiers: number[];
}

export const explorerDisque = async (params: {
  vue: VueDisque;
  dossier?: number | null;
  q?: string;
  type?: string;
  tri?: string;
  ordre?: string;
  page: number;
  limit?: number;
}): Promise<ContenuDisque> => {
  try {
    const res = await api.get("/api/disque", { params });
    return res.data;
  } catch (error: any) {
    throw erreur(error, "Les fichiers n'ont pas pu être chargés");
  }
};

export const getDossiers = async (): Promise<
  Pick<DossierDisque, "idDossier" | "nom" | "idParent" | "couleur">[]
> => {
  try {
    const res = await api.get("/api/disque/arborescence");
    return res.data.dossiers;
  } catch (error: any) {
    throw erreur(error, "Les dossiers n'ont pas pu être chargés");
  }
};

export const creerDossier = async (nom: string, idParent: number | null) => {
  try {
    await api.post("/api/disque/dossiers", { nom, idParent });
  } catch (error: any) {
    throw erreur(error, "Le dossier n'a pas pu être créé");
  }
};

export const renommerDossier = async (id: number, nom: string) => {
  try {
    await api.patch(`/api/disque/dossiers/${id}`, { nom });
  } catch (error: any) {
    throw erreur(error, "Le dossier n'a pas pu être renommé");
  }
};

/** Envoie un fichier ; `progression` reçoit une valeur de 0 à 1. */
export const envoyerFichier = async (
  fichier: File,
  idDossier: number | null,
  progression: (part: number) => void,
) => {
  const donnees = new FormData();
  if (idDossier) donnees.append("idDossier", String(idDossier));
  donnees.append("disque", fichier);
  try {
    await api.post("/api/disque/fichiers", donnees, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => progression(e.total ? e.loaded / e.total : 0),
    });
  } catch (error: any) {
    throw erreur(error, "L'envoi a échoué");
  }
};

export type ModificationFichier = Partial<{
  nom: string;
  description: string;
  favori: boolean;
  idCategorie: number | null;
  modeAcces: FichierDisque["modeAcces"];
  statut: "brouillon" | "publie" | "archive";
  idEvenement: number | null;
  lienEvenement: FichierDisque["lienEvenement"];
}>;

export const modifierFichier = async (
  id: number,
  donnees: ModificationFichier,
): Promise<FichierDisque> => {
  try {
    const res = await api.patch(`/api/disque/fichiers/${id}`, donnees);
    return res.data.data;
  } catch (error: any) {
    throw erreur(error, "Le fichier n'a pas pu être modifié");
  }
};

const agir = async (action: string, corps: object): Promise<string> => {
  try {
    const res = await api.post(`/api/disque/${action}`, corps);
    return res.data.message;
  } catch (error: any) {
    throw erreur(error, "L'action a échoué");
  }
};

export const deplacerElements = (
  selection: SelectionDisque,
  destination: number | null,
) => agir("deplacer", { ...selection, destination });

export const dupliquerFichiers = (fichiers: number[]) =>
  agir("dupliquer", { fichiers });

export const mettreCorbeille = (selection: SelectionDisque) =>
  agir("corbeille", selection);

export const restaurerElements = (selection: SelectionDisque) =>
  agir("restaurer", selection);

/** Suppression définitive d'une sélection, ou de toute la corbeille. */
export const supprimerElements = (selection: SelectionDisque | { tout: true }) =>
  agir("supprimer", selection);

/** Adresse d'affichage d'un fichier ; la session est vérifiée par l'API. */
export const urlApercu = (idFichier: number, index = 0): string =>
  `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")}/api/disque/fichiers/${idFichier}/apercu/${index}`;
