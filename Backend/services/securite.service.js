import { Op } from "sequelize";
import { Bannissement, TentativeConnexion } from "../models/index.model.js";
import { parametres } from "./parametres.service.js";
import {
  adresseIp,
  analyserAgent,
  estIpLocale,
  paysDe,
} from "../utils/requete.js";

const DUREE_CACHE = 30 * 1000;
let cache = { charge: 0, ip: new Map(), pays: new Map(), compte: new Map() };

/** Bannissements en vigueur, relus au plus toutes les 30 secondes. */
const charger = async (forcer = false) => {
  if (!forcer && Date.now() - cache.charge < DUREE_CACHE) return cache;
  const lignes = await Bannissement.findAll({
    where: {
      actif: true,
      [Op.or]: [{ expireLe: null }, { expireLe: { [Op.gt]: new Date() } }],
    },
  });
  const neuf = { charge: Date.now(), ip: new Map(), pays: new Map(), compte: new Map() };
  for (const b of lignes) neuf[b.type].set(String(b.valeur), b);
  cache = neuf;
  return cache;
};

export const rafraichirBannissements = () => charger(true);

const enVigueur = (b) => (b && (!b.expireLe || b.expireLe > new Date()) ? b : null);

/** Bannissement applicable à une adresse IP ou à son pays. */
export const bannissementReseau = async (ip) => {
  if (!ip) return null;
  const c = await charger();
  const pays = c.pays.size ? paysDe(ip) : null;
  return enVigueur(c.ip.get(ip)) || enVigueur(pays && c.pays.get(pays));
};

export const bannissementCompte = async (idUtilisateur) => {
  const c = await charger();
  return enVigueur(c.compte.get(String(idUtilisateur)));
};

/** Refuse les requêtes provenant d'une IP ou d'un pays banni. */
export const filtrerBannis = async (req, res, next) => {
  try {
    const ban = await bannissementReseau(adresseIp(req));
    if (!ban) return next();
    return res.status(403).json({
      message: "L'accès à ce site vous a été restreint.",
      banni: true,
    });
  } catch {
    // Une panne de la base ne doit pas fermer le site.
    return next();
  }
};

export const enregistrerTentative = async (
  req,
  { email, idUtilisateur, reussie, motif },
) => {
  try {
    const ip = adresseIp(req);
    const { appareil, navigateur, systeme } = analyserAgent(
      req.headers["user-agent"],
    );
    await TentativeConnexion.create({
      email: String(email || "").slice(0, 150) || null,
      idUtilisateur: idUtilisateur || null,
      reussie,
      motif: motif || null,
      ip,
      pays: paysDe(ip),
      appareil,
      navigateur,
      systeme,
    });
    if (!reussie) await bloquerSiNecessaire(ip);
  } catch (e) {
    console.error("Erreur enregistrement connexion :", e.message);
  }
};

const echecsRecents = (ip) => {
  const { fenetreMinutes } = parametres("securite");
  return TentativeConnexion.count({
    where: {
      ip,
      reussie: false,
      motif: "identifiants",
      createdAt: {
        [Op.gt]: new Date(Date.now() - Number(fenetreMinutes) * 60000),
      },
    },
  });
};

// Au-delà du seuil d'échecs, l'IP est bannie pour une durée limitée.
const bloquerSiNecessaire = async (ip) => {
  const { blocageAutomatique, echecsMax, blocageMinutes } =
    parametres("securite");
  if (!blocageAutomatique || estIpLocale(ip)) return;
  if ((await echecsRecents(ip)) < Number(echecsMax)) return;
  if ((await charger()).ip.has(ip)) return;
  await Bannissement.create({
    type: "ip",
    valeur: ip,
    libelle: ip,
    motif: `${echecsMax} échecs de connexion`,
    automatique: true,
    expireLe: new Date(Date.now() + Number(blocageMinutes) * 60000),
  });
  await charger(true);
};
