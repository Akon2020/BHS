import crypto from "crypto";
import os from "os";
import path from "path";
import { Op, QueryTypes } from "sequelize";
import db from "../database/db.js";
import { JWT_SECRET } from "../config/env.js";
import { ErreurSysteme, Visite } from "../models/index.model.js";
import { parametres } from "../services/parametres.service.js";
import {
  espaceDisque,
  resumeRequetes,
  tailleDossier,
} from "../services/supervision.service.js";
import { ajouterJours, aujourdhui, debutJour } from "../utils/dates.js";
import { filtreTexte, listerAvecPagination } from "../utils/liste.js";
import { adresseIp, analyserAgent, paysDe } from "../utils/requete.js";

/* --------------------------------- Visites -------------------------------- */

const court = (v, max) => String(v || "").trim().slice(0, max) || null;

const domaine = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "").slice(0, 255);
  } catch {
    return null;
  }
};

/** Enregistre une page vue, sans cookie ni adresse IP conservée. */
export const enregistrerVisite = async (req, res) => {
  res.status(204).end();
  if (!parametres("securite").suiviVisites) return;

  const chemin = court(req.body?.chemin, 255)?.split(/[?#]/)[0];
  const ua = req.headers["user-agent"];
  const agent = analyserAgent(ua);
  if (!chemin?.startsWith("/") || chemin.startsWith("/admin") || agent.robot) return;

  try {
    const ip = adresseIp(req);
    const empreinte = crypto
      .createHash("sha256")
      .update(`${aujourdhui()}|${JWT_SECRET}|${ip}|${ua}`)
      .digest("hex");
    const recente = await Visite.count({
      where: {
        empreinte,
        chemin,
        createdAt: { [Op.gt]: new Date(Date.now() - 10000) },
      },
    });
    if (recente) return;

    const source = domaine(req.body?.provenance);
    await Visite.create({
      empreinte,
      chemin,
      titre: court(req.body?.titre, 255),
      provenance: source && source !== domaine(req.headers.origin) ? source : null,
      pays: paysDe(ip),
      appareil: agent.appareil,
      navigateur: agent.navigateur,
      systeme: agent.systeme,
      langue: court(req.headers["accept-language"]?.split(",")[0], 10),
    });
  } catch (e) {
    console.error("Visite non enregistrée :", e.message);
  }
};

const lire = (sql, replacements) =>
  db.query(sql, { replacements, type: QueryTypes.SELECT });

// `colonne` provient uniquement des appels ci-dessous, jamais de la requête.
const regrouper = (colonne, debut, limite = 10) =>
  lire(
    `SELECT COALESCE(\`${colonne}\`, '') AS cle, COUNT(*) AS vues,
            COUNT(DISTINCT empreinte) AS visiteurs
       FROM visites WHERE createdAt >= :debut
      GROUP BY cle ORDER BY visiteurs DESC, vues DESC LIMIT ${limite}`,
    { debut },
  );

const totaux = async (debut, fin) => {
  const [t] = await lire(
    `SELECT COUNT(*) AS vues, COUNT(DISTINCT empreinte) AS visiteurs
       FROM visites WHERE createdAt >= :debut AND createdAt < :fin`,
    { debut, fin },
  );
  return { vues: Number(t.vues), visiteurs: Number(t.visiteurs) };
};

export const getVisites = async (req, res) => {
  const jours = [1, 7, 30, 90, 365].includes(Number(req.query.jours))
    ? Number(req.query.jours)
    : 30;
  const premierJour = ajouterJours(aujourdhui(), 1 - jours);
  const debut = debutJour(premierJour);

  const [
    actuel,
    precedent,
    [enLigne],
    parTranche,
    pages,
    pays,
    appareils,
    navigateurs,
    systemes,
    provenances,
  ] = await Promise.all([
    totaux(debut, new Date()),
    totaux(debutJour(ajouterJours(premierJour, -jours)), debut),
    lire(
      "SELECT COUNT(DISTINCT empreinte) AS n FROM visites WHERE createdAt >= :depuis",
      { depuis: new Date(Date.now() - 5 * 60000) },
    ),
    lire(
      `SELECT DATE_FORMAT(DATE_ADD(createdAt, INTERVAL 2 HOUR), :format) AS cle,
              COUNT(*) AS vues, COUNT(DISTINCT empreinte) AS visiteurs
         FROM visites WHERE createdAt >= :debut GROUP BY cle ORDER BY cle`,
      { debut, format: jours === 1 ? "%H" : "%Y-%m-%d" },
    ),
    regrouper("chemin", debut),
    regrouper("pays", debut, 20),
    regrouper("appareil", debut),
    regrouper("navigateur", debut),
    regrouper("systeme", debut),
    regrouper("provenance", debut),
  ]);

  // Les jours (ou heures) sans visite apparaissent à zéro.
  const index = new Map(parTranche.map((l) => [l.cle, l]));
  const cles =
    jours === 1
      ? Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"))
      : Array.from({ length: jours }, (_, i) => ajouterJours(premierJour, i));

  return res.status(200).json({
    jours,
    ...actuel,
    precedent,
    enLigne: Number(enLigne.n),
    suiviActif: parametres("securite").suiviVisites !== false,
    evolution: cles.map((cle) => ({
      cle,
      vues: Number(index.get(cle)?.vues || 0),
      visiteurs: Number(index.get(cle)?.visiteurs || 0),
    })),
    pages,
    pays,
    appareils,
    navigateurs,
    systemes,
    provenances,
  });
};

/* ---------------------------- Santé du système ---------------------------- */

const etatBase = async () => {
  const debut = process.hrtime.bigint();
  const latence = () =>
    Math.round(Number(process.hrtime.bigint() - debut) / 1e5) / 10;
  try {
    await db.query("SELECT 1", { logging: false });
    const latenceMs = latence();
    const [t] = await lire(
      `SELECT SUM(data_length + index_length) AS taille, COUNT(*) AS nombre
         FROM information_schema.tables WHERE table_schema = DATABASE()`,
    );
    return {
      ok: true,
      latenceMs,
      taille: Number(t.taille || 0),
      tables: Number(t.nombre),
    };
  } catch (e) {
    return { ok: false, latenceMs: latence(), message: e.message };
  }
};

export const getSante = async (req, res) => {
  const minutes = [15, 60, 360, 1440].includes(Number(req.query.minutes))
    ? Number(req.query.minutes)
    : 60;
  const [base, disque, fichiers, erreursOuvertes] = await Promise.all([
    etatBase(),
    espaceDisque(process.cwd()),
    tailleDossier(path.join(process.cwd(), "uploads")),
    ErreurSysteme.count({ where: { resolue: false } }).catch(() => 0),
  ]);
  return res.status(200).json({
    demarreLe: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    disponibiliteSecondes: Math.round(process.uptime()),
    versionNode: process.version,
    memoire: {
      processus: process.memoryUsage().rss,
      total: os.totalmem(),
      libre: os.freemem(),
    },
    processeurs: os.cpus().length,
    base,
    disque,
    fichiers,
    erreursOuvertes,
    requetes: resumeRequetes(minutes),
  });
};

export const getErreurs = async (req, res) => {
  const { q, etat } = req.query;
  const { lignes, meta } = await listerAvecPagination(
    ErreurSysteme,
    { page: 1, ...req.query },
    {
      where: {
        ...(etat === "ouverte" || etat === "resolue"
          ? { resolue: etat === "resolue" }
          : {}),
        ...filtreTexte(q, ["message", "route"]),
      },
      order: [["derniereFois", "DESC"]],
    },
    10,
  );
  return res.status(200).json({ ...meta, erreurs: lignes });
};

export const updateErreur = async (req, res) => {
  const erreur = await ErreurSysteme.findByPk(req.params.id);
  if (!erreur) return res.status(404).json({ message: "Erreur introuvable." });
  await erreur.update({ resolue: req.body?.resolue !== false });
  req.cibleJournal = erreur.message.slice(0, 200);
  return res.status(200).json({ message: "Erreur mise à jour", data: erreur });
};
