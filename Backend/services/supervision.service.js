import crypto from "crypto";
import fs from "fs/promises";
import { Op } from "sequelize";
import {
  ErreurSysteme,
  JournalActivite,
  TentativeConnexion,
  Visite,
} from "../models/index.model.js";
import { parametres } from "./parametres.service.js";
import { adresseIp, paysDe } from "../utils/requete.js";

/* -------------------------- Mesure des requêtes -------------------------- */

const TAILLE_MAX = 5000;
const mesures = [];

const routeGenerique = (url) =>
  url
    .split("?")[0]
    .replace(/\/\d+(?=\/|$)/g, "/:id")
    .slice(0, 120);

/** Conserve en mémoire la durée et le statut des dernières requêtes. */
export const mesurerRequetes = (req, res, next) => {
  const debut = process.hrtime.bigint();
  res.on("finish", () => {
    if (!req.originalUrl.startsWith("/api/")) return;
    mesures.push({
      t: Date.now(),
      route: `${req.method} ${routeGenerique(req.originalUrl)}`,
      ms: Number(process.hrtime.bigint() - debut) / 1e6,
      statut: res.statusCode,
    });
    if (mesures.length > TAILLE_MAX) mesures.splice(0, mesures.length - TAILLE_MAX);
  });
  next();
};

const centile = (valeurs, p) => {
  if (!valeurs.length) return 0;
  const t = [...valeurs].sort((a, b) => a - b);
  return t[Math.min(Math.floor(t.length * p), t.length - 1)];
};
const moyenne = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
const arrondi = (n) => Math.round(n * 10) / 10;

export const resumeRequetes = (minutes = 60) => {
  const seuil = Date.now() - minutes * 60000;
  const recentes = mesures.filter((m) => m.t >= seuil);
  const parRoute = new Map();
  const parTranche = new Map();
  const pas = Math.max(Math.round(minutes / 12), 1) * 60000;
  for (const m of recentes) {
    if (!parRoute.has(m.route)) parRoute.set(m.route, []);
    parRoute.get(m.route).push(m);
    const tranche = Math.floor(m.t / pas) * pas;
    const c = parTranche.get(tranche) || { durees: [], erreurs: 0 };
    c.durees.push(m.ms);
    if (m.statut >= 500) c.erreurs += 1;
    parTranche.set(tranche, c);
  }
  const durees = recentes.map((m) => m.ms);
  return {
    minutes,
    total: recentes.length,
    erreurs: recentes.filter((m) => m.statut >= 500).length,
    refus: recentes.filter((m) => m.statut >= 400 && m.statut < 500).length,
    moyenneMs: arrondi(moyenne(durees)),
    p95Ms: arrondi(centile(durees, 0.95)),
    evolution: [...parTranche.entries()]
      .sort(([a], [b]) => a - b)
      .map(([t, c]) => ({
        instant: new Date(t).toISOString(),
        requetes: c.durees.length,
        moyenneMs: arrondi(moyenne(c.durees)),
        erreurs: c.erreurs,
      })),
    plusLentes: [...parRoute.entries()]
      .map(([route, l]) => ({
        route,
        appels: l.length,
        moyenneMs: arrondi(moyenne(l.map((m) => m.ms))),
        p95Ms: arrondi(centile(l.map((m) => m.ms), 0.95)),
        erreurs: l.filter((m) => m.statut >= 500).length,
      }))
      .sort((a, b) => b.p95Ms - a.p95Ms)
      .slice(0, 10),
  };
};

/* ---------------------------- Erreurs de l'API ---------------------------- */

export const enregistrerErreur = async (err, req) => {
  try {
    const route = routeGenerique(req.originalUrl || "");
    const message = String(err?.message || err || "Erreur inconnue").slice(0, 500);
    const signature = crypto
      .createHash("sha256")
      .update(`${req.method}|${route}|${message}`)
      .digest("hex");
    const existante = await ErreurSysteme.findOne({ where: { signature } });
    if (existante) {
      existante.occurrences += 1;
      existante.derniereFois = new Date();
      existante.resolue = false;
      await existante.save();
      return;
    }
    await ErreurSysteme.create({
      signature,
      message,
      methode: req.method,
      route,
      pile: String(err?.stack || "").slice(0, 5000) || null,
      derniereFois: new Date(),
    });
  } catch (e) {
    console.error("Erreur non enregistrée :", e.message);
  }
};

/* --------------------------- Journal d'activité --------------------------- */

const MODULES = {
  auth: "Compte",
  users: "Utilisateurs",
  equipes: "Équipe",
  contacts: "Messages",
  categories: "Catégories",
  blogs: "Blog",
  commentaires: "Commentaires",
  evenements: "Événements",
  abonnes: "Abonnés",
  newsletters: "Newsletter",
  identites: "Identités",
  fichiers: "Fichiers",
  disque: "Fichiers",
  messages: "Messages",
  pointages: "Pointage",
  temoignages: "Témoignages",
  dons: "Dons",
  agenda: "Agenda",
  anniversaires: "Anniversaires",
  taches: "Tâches",
  calendrier: "Calendrier",
  notifications: "Notifications",
  prieres: "Table de prière",
  galeries: "Galerie",
  parametres: "Paramètres",
  securite: "Sécurité",
  supervision: "Supervision",
  rapports: "Rapports",
};

const ACTIONS = { POST: "création", PUT: "modification", PATCH: "modification", DELETE: "suppression" };
const CHAMPS_TITRE = ["titre", "nomReference", "titreInterne", "nomComplet", "nom", "nomCategorie", "auteur", "sujet", "objetMail", "libelle", "intention", "email"];

const decrireCible = (req) => {
  const corps = req.body || {};
  const titre = CHAMPS_TITRE.map((c) => corps[c]).find(
    (v) => typeof v === "string" && v.trim(),
  );
  const id = req.originalUrl.split("?")[0].match(/\/(\d+)(?=\/|$)/)?.[1];
  return [titre?.trim().slice(0, 200), id && `n° ${id}`].filter(Boolean).join(" · ") || null;
};

/** Consigne les écritures réussies d'un utilisateur connecté. */
export const journaliser = (req, res, next) => {
  const ecriture = ACTIONS[req.method];
  if (!ecriture) return next();
  res.on("finish", () => {
    const u = req.user;
    if (!u || res.statusCode >= 400 || req.sansJournal) return;
    const chemin = req.originalUrl.split("?")[0];
    const segment = chemin.split("/")[2];
    // Lire ses notifications n'est pas une action sur le site.
    if (segment === "notifications") return;
    const ip = adresseIp(req);
    JournalActivite.create({
      idUtilisateur: u.idUtilisateur,
      nomUtilisateur: u.nomComplet,
      role: u.role,
      action: req.actionJournal || ecriture,
      module: MODULES[segment] || segment || "Autre",
      cible: req.cibleJournal || decrireCible(req),
      methode: req.method,
      route: chemin.slice(0, 255),
      statutHttp: res.statusCode,
      ip,
      pays: paysDe(ip),
    }).catch((e) => console.error("Journal non enregistré :", e.message));
  });
  next();
};

/* ------------------------------- Entretien ------------------------------- */

/** Supprime les données plus anciennes que la durée de conservation. */
export const purgerHistorique = async () => {
  const s = parametres("securite");
  const avant = (jours) => ({
    createdAt: { [Op.lt]: new Date(Date.now() - Number(jours) * 86400000) },
  });
  const visites = await Visite.destroy({ where: avant(s.conservationVisitesJours) });
  const journal = await JournalActivite.destroy({ where: avant(s.conservationJournalJours) });
  const connexions = await TentativeConnexion.destroy({
    where: avant(s.conservationJournalJours),
  });
  return { visites, journal, connexions };
};

export const espaceDisque = async (dossier) => {
  try {
    const s = await fs.statfs(dossier);
    return { total: s.blocks * s.bsize, libre: s.bavail * s.bsize };
  } catch {
    return null;
  }
};

export const tailleDossier = async (dossier) => {
  let taille = 0;
  let nombre = 0;
  const entrees = await fs
    .readdir(dossier, { withFileTypes: true, recursive: true })
    .catch(() => []);
  for (const e of entrees) {
    if (!e.isFile()) continue;
    const s = await fs.stat(`${e.parentPath || e.path}/${e.name}`).catch(() => null);
    if (s) {
      taille += s.size;
      nombre += 1;
    }
  }
  return { taille, nombre };
};
