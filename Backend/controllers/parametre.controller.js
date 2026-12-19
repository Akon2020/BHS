import transporter from "../config/nodemailer.js";
import {
  SECTIONS_PRIVEES,
  SECTIONS_PUBLIQUES,
  enregistrerSection,
  parametresEnregistres,
  reinitialiserSection,
  versAdmin,
} from "../services/parametres.service.js";
import { valideEmail } from "../middlewares/email.middleware.js";

const TAILLE_MAX = 200 * 1024;

/** Entier borné, ou valeur par défaut si la saisie est invalide. */
const entier = (v, min, max, defaut) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : defaut;
};

const cleDepuis = (libelle) =>
  libelle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 60);

// Contrôles propres aux sections dont dépend le fonctionnement de l'API.
const CONTROLES = {
  securite: (v) => ({
    valeurs: {
      echecsMax: entier(v.echecsMax, 3, 50, 5),
      fenetreMinutes: entier(v.fenetreMinutes, 1, 1440, 15),
      blocageMinutes: entier(v.blocageMinutes, 1, 525600, 30),
      blocageAutomatique: v.blocageAutomatique !== false,
      suiviVisites: v.suiviVisites !== false,
      conservationVisitesJours: entier(v.conservationVisitesJours, 7, 3650, 365),
      conservationJournalJours: entier(v.conservationJournalJours, 30, 3650, 365),
    },
  }),
  email: (v) => {
    if (v.expediteurEmail && !valideEmail(v.expediteurEmail)) {
      return { erreur: "L'adresse d'expédition est invalide." };
    }
    return { valeurs: { ...v, port: entier(v.port, 1, 65535, 465) } };
  },
  listes: (v) => {
    const groupes = (v.groupesAnniversaire || [])
      .map((g) => ({
        libelle: String(g.libelle || "").trim().slice(0, 60),
        cle: g.cle || cleDepuis(String(g.libelle || "")),
      }))
      .filter((g) => g.libelle && g.cle);
    if (!groupes.length) return { erreur: "Gardez au moins un groupe." };
    if (new Set(groupes.map((g) => g.cle)).size !== groupes.length) {
      return { erreur: "Deux groupes portent le même nom." };
    }
    return { valeurs: { ...v, groupesAnniversaire: groupes } };
  },
};

// Public : uniquement les sections du site qui ont été modifiées.
export const getParametresPublics = (req, res) => {
  res.set("Cache-Control", "no-cache");
  return res
    .status(200)
    .json({ parametres: parametresEnregistres(SECTIONS_PUBLIQUES) });
};

export const getParametresAdmin = (req, res) =>
  res.status(200).json({
    parametres: parametresEnregistres(SECTIONS_PUBLIQUES),
    prives: Object.fromEntries(SECTIONS_PRIVEES.map((s) => [s, versAdmin(s)])),
  });

// Listes utiles aux formulaires de toute l'équipe (groupes d'anniversaire).
export const getListes = (req, res) =>
  res.status(200).json({ listes: versAdmin("listes") });

export const updateParametres = async (req, res) => {
  const { section } = req.params;
  if (![...SECTIONS_PUBLIQUES, ...SECTIONS_PRIVEES].includes(section)) {
    return res.status(404).json({ message: "Section inconnue." });
  }
  const recu = req.body?.valeurs;
  if (!recu || typeof recu !== "object" || Array.isArray(recu)) {
    return res.status(400).json({ message: "Valeurs invalides." });
  }
  if (JSON.stringify(recu).length > TAILLE_MAX) {
    return res.status(400).json({ message: "Le contenu est trop volumineux." });
  }
  const { valeurs = recu, erreur } = CONTROLES[section]?.(recu) || {};
  if (erreur) return res.status(400).json({ message: erreur });

  await enregistrerSection(section, valeurs, req.user?.idUtilisateur);
  req.cibleJournal = `Section ${section}`;
  return res.status(200).json({
    message: "Paramètres enregistrés",
    valeurs: SECTIONS_PRIVEES.includes(section) ? versAdmin(section) : valeurs,
  });
};

export const resetParametres = async (req, res) => {
  const { section } = req.params;
  if (![...SECTIONS_PUBLIQUES, ...SECTIONS_PRIVEES].includes(section)) {
    return res.status(404).json({ message: "Section inconnue." });
  }
  await reinitialiserSection(section);
  req.cibleJournal = `Section ${section} (valeurs d'origine)`;
  return res.status(200).json({
    message: "Valeurs d'origine rétablies",
    valeurs: SECTIONS_PRIVEES.includes(section) ? versAdmin(section) : {},
  });
};

export const uploadImageSite = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Choisissez une image." });
  }
  return res
    .status(201)
    .json({ message: "Image envoyée", chemin: req.file.path });
};

export const testerEmail = async (req, res) => {
  try {
    await transporter.verify();
    await transporter.sendMail({
      to: req.user.email,
      subject: "Test des paramètres email",
      html: "<p>La configuration email du site fonctionne.</p>",
    });
    return res
      .status(200)
      .json({ message: `Email de test envoyé à ${req.user.email}` });
  } catch (e) {
    return res
      .status(502)
      .json({ message: `Le serveur email a refusé la connexion : ${e.message}` });
  }
};
