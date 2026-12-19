/* Types des outils d'administration : listes, statistiques, supervision. */

export interface ReponsePaginee {
  total: number;
  page: number;
  pages: number;
}

export type TonCarte = "primaire" | "succes" | "attention" | "danger" | "info";

export interface CarteStatistique {
  label: string;
  valeur: number | string;
  icone: string;
  ton?: TonCarte;
  detail?: string;
  format?: "octets";
}

export interface ResultatRecherche {
  titre: string;
  detail: string;
  lien: string;
}

export interface GroupeRecherche {
  libelle: string;
  icone: string;
  resultats: ResultatRecherche[];
}

/* ------------------------------- Supervision ------------------------------ */

export interface LigneVisites {
  cle: string;
  vues: number;
  visiteurs: number;
}

export interface StatistiquesVisites {
  jours: number;
  vues: number;
  visiteurs: number;
  precedent: { vues: number; visiteurs: number };
  enLigne: number;
  suiviActif: boolean;
  evolution: LigneVisites[];
  pages: LigneVisites[];
  pays: LigneVisites[];
  appareils: LigneVisites[];
  navigateurs: LigneVisites[];
  systemes: LigneVisites[];
  provenances: LigneVisites[];
}

export interface SanteSysteme {
  demarreLe: string;
  disponibiliteSecondes: number;
  versionNode: string;
  memoire: { processus: number; total: number; libre: number };
  processeurs: number;
  base: {
    ok: boolean;
    latenceMs: number;
    taille?: number;
    tables?: number;
    message?: string;
  };
  disque: { total: number; libre: number } | null;
  fichiers: { taille: number; nombre: number };
  erreursOuvertes: number;
  requetes: {
    minutes: number;
    total: number;
    erreurs: number;
    refus: number;
    moyenneMs: number;
    p95Ms: number;
    evolution: {
      instant: string;
      requetes: number;
      moyenneMs: number;
      erreurs: number;
    }[];
    plusLentes: {
      route: string;
      appels: number;
      moyenneMs: number;
      p95Ms: number;
      erreurs: number;
    }[];
  };
}

export interface ErreurSysteme {
  idErreur: number;
  message: string;
  methode?: string | null;
  route?: string | null;
  pile?: string | null;
  occurrences: number;
  derniereFois: string;
  createdAt: string;
  resolue: boolean;
}

/* -------------------------------- Sécurité -------------------------------- */

export interface TentativeConnexion {
  idTentative: number;
  email?: string | null;
  idUtilisateur?: number | null;
  reussie: boolean;
  motif?: "identifiants" | "compte_banni" | null;
  ip?: string | null;
  pays?: string | null;
  appareil?: string | null;
  navigateur?: string | null;
  systeme?: string | null;
  createdAt: string;
}

export type TypeBannissement = "ip" | "pays" | "compte";

export interface Bannissement {
  idBannissement: number;
  type: TypeBannissement;
  valeur: string;
  libelle?: string | null;
  motif?: string | null;
  automatique: boolean;
  expireLe?: string | null;
  actif: boolean;
  createdAt: string;
  createur?: { idUtilisateur: number; nomComplet: string } | null;
}

export interface EntreeJournal {
  idJournal: number;
  nomUtilisateur?: string | null;
  role?: string | null;
  action: string;
  module: string;
  cible?: string | null;
  route: string;
  ip?: string | null;
  pays?: string | null;
  createdAt: string;
}

/* -------------------------------- Rapports -------------------------------- */

export interface RapportCatalogue {
  cle: string;
  titre: string;
  description: string;
  groupe: string;
  periode: boolean;
}

export interface ApercuRapport {
  cle: string;
  titre: string;
  colonnes: { titre: string; poids: number }[];
  lignes: (string | number)[][];
  total: number;
  periode: string | null;
}

/* -------------------------- Gestionnaire de fichiers ---------------------- */

export interface DossierDisque {
  idDossier: number;
  nom: string;
  idParent: number | null;
  couleur?: string | null;
  supprimeLe?: string | null;
  createdAt: string;
  updatedAt: string;
  nombreElements: number;
}

export interface PieceFichier {
  nomOriginal: string;
  nomStocke: string;
  chemin: string;
  typeMime: string;
  taille: number;
}

export interface FichierDisque {
  idFichier: number;
  nomReference: string;
  slug: string;
  description?: string | null;
  statut: "brouillon" | "publie" | "programme" | "archive";
  modeAcces: "lecture" | "telechargement";
  fichiers: PieceFichier[];
  nombreFichiers: number;
  tailleTotale: number;
  idDossier: number | null;
  idCategorie: number | null;
  favori: boolean;
  supprimeLe?: string | null;
  idEvenement?: number | null;
  lienEvenement?: "recit" | "compte_rendu" | null;
  createdAt: string;
  updatedAt: string;
  createur?: { idUtilisateur: number; nomComplet: string } | null;
  categorie?: { idCategorie: number; nomCategorie: string } | null;
  dossier?: { idDossier: number; nom: string } | null;
  evenement?: { idEvenement: number; titre: string } | null;
}

export type VueDisque =
  | "dossier"
  | "recents"
  | "favoris"
  | "publies"
  | "corbeille";

export interface ContenuDisque extends ReponsePaginee {
  chemin: { idDossier: number; nom: string }[];
  dossiers: DossierDisque[];
  fichiers: FichierDisque[];
}

/* ---------------------------- Liens d'événement --------------------------- */

export interface LiensEvenement {
  galeries: {
    idGalerie: number;
    titre: string;
    slug: string;
    imageCouverture?: string | null;
    dateActivite?: string | null;
    statut: string;
  }[];
  articles: {
    idBlog: number;
    titre: string;
    slug: string;
    extrait?: string | null;
    imageUne?: string | null;
    statut: string;
  }[];
  documents: {
    idFichier: number;
    nomReference: string;
    slug: string;
    description?: string | null;
    lienEvenement: "recit" | "compte_rendu" | null;
    statut: string;
    modeAcces: string;
    tailleTotale: number;
  }[];
}
