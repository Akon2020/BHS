import crypto from "crypto";
import { Parametre } from "../models/index.model.js";
import {
  CONTACT_EMAIL,
  EMAIL,
  EMAIL_HOST,
  EMAIL_PASSWORD,
  JWT_SECRET,
} from "../config/env.js";

/**
 * Sections lisibles par le site public. Leurs valeurs par défaut vivent dans
 * le front (`Frontend/lib/parametres.ts`) : seules les modifications sont
 * enregistrées en base.
 */
export const SECTIONS_PUBLIQUES = [
  "identite",
  "contact",
  "reseaux",
  "apparence",
  "navigation",
  "accueil",
  "apropos",
  "services",
  "pages",
  "don",
  "seo",
  "legal",
];

/** Sections réservées à l'administration, utilisées par l'API. */
export const SECTIONS_PRIVEES = ["email", "securite", "listes"];

// Valeurs dont l'API a besoin pour fonctionner sans réglage enregistré.
const DEFAUTS_API = {
  identite: { nom: "Burning Heart", nomComplet: "Burning Heart IHS" },
  contact: { email: CONTACT_EMAIL || "contact@burningheartihs.org" },
  reseaux: {
    facebook: "https://facebook.com/burningheart87",
    instagram: "https://instagram.com/burningheart87",
    youtube: "https://youtube.com/@burningheart-bhis",
  },
  email: {
    hote: EMAIL_HOST || "",
    port: 465,
    utilisateur: EMAIL || "",
    motDePasse: EMAIL_PASSWORD || "",
    expediteurEmail: EMAIL || "",
    expediteurNom: "BurningHeart IHS",
    notificationsActives: true,
  },
  securite: {
    echecsMax: 5,
    fenetreMinutes: 15,
    blocageMinutes: 30,
    blocageAutomatique: true,
    suiviVisites: true,
    conservationVisitesJours: 365,
    conservationJournalJours: 365,
  },
  listes: {
    groupesAnniversaire: [
      { cle: "burning_heart", libelle: "Burning Heart" },
      { cle: "union_benie", libelle: "Union Bénie" },
    ],
  },
};

/* ------------------------ Chiffrement des secrets ------------------------ */

const cleChiffrement = () =>
  crypto.createHash("sha256").update(`parametres:${JWT_SECRET}`).digest();

export const chiffrer = (texte) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", cleChiffrement(), iv);
  const donnees = Buffer.concat([c.update(String(texte), "utf8"), c.final()]);
  return `gcm:${[iv, c.getAuthTag(), donnees].map((b) => b.toString("base64")).join(":")}`;
};

const dechiffrer = (valeur) => {
  if (!String(valeur).startsWith("gcm:")) return "";
  try {
    const [iv, tag, donnees] = valeur
      .slice(4)
      .split(":")
      .map((p) => Buffer.from(p, "base64"));
    const d = crypto.createDecipheriv("aes-256-gcm", cleChiffrement(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(donnees), d.final()]).toString("utf8");
  } catch {
    return "";
  }
};

/* ------------------------------ Cache mémoire ----------------------------- */

let cache = {};
const abonnes = new Set();

/** Exécute une fonction à chaque modification des réglages. */
export const surChangement = (fn) => abonnes.add(fn);

export const chargerParametres = async () => {
  const lignes = await Parametre.findAll();
  // MariaDB renvoie les colonnes JSON sous forme de texte.
  cache = Object.fromEntries(
    lignes.map((l) => [
      l.section,
      typeof l.valeurs === "string" ? JSON.parse(l.valeurs) : l.valeurs || {},
    ]),
  );
  abonnes.forEach((fn) => fn());
};

/** Réglages d'une section, valeurs par défaut comprises (lecture immédiate). */
export const parametres = (section) => ({
  ...(DEFAUTS_API[section] || {}),
  ...(cache[section] || {}),
});

/** Uniquement ce qui a été enregistré dans l'administration. */
export const parametresEnregistres = (sections) =>
  Object.fromEntries(
    sections.filter((s) => cache[s]).map((s) => [s, cache[s]]),
  );

export const configurationEmail = () => {
  const c = parametres("email");
  const stocke = cache.email?.motDePasse;
  return { ...c, motDePasse: stocke ? dechiffrer(stocke) : EMAIL_PASSWORD };
};

/** Section privée prête à être envoyée à l'écran, sans aucun secret. */
export const versAdmin = (section) => {
  const valeurs = parametres(section);
  if (section !== "email") return valeurs;
  const { motDePasse, ...reste } = valeurs;
  return { ...reste, motDePasseDefini: Boolean(motDePasse) };
};

export const enregistrerSection = async (section, valeurs, idUtilisateur) => {
  let donnees = valeurs;
  if (section === "email") {
    const { motDePasse, ...reste } = valeurs;
    delete reste.motDePasseDefini;
    donnees = reste;
    if (motDePasse) donnees.motDePasse = chiffrer(motDePasse);
    else if (cache.email?.motDePasse) donnees.motDePasse = cache.email.motDePasse;
  }
  await Parametre.upsert({
    section,
    valeurs: donnees,
    modifiePar: idUtilisateur || null,
  });
  await chargerParametres();
};

export const reinitialiserSection = async (section) => {
  await Parametre.destroy({ where: { section } });
  await chargerParametres();
};
