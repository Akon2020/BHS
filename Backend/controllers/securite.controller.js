import { Op } from "sequelize";
import {
  Bannissement,
  JournalActivite,
  TentativeConnexion,
  Utilisateur,
} from "../models/index.model.js";
import { rafraichirBannissements } from "../services/securite.service.js";
import {
  filtrePeriode,
  filtreTexte,
  filtreValeur,
  listerAvecPagination,
} from "../utils/liste.js";
import { adresseIp, paysDe } from "../utils/requete.js";

const TYPES = ["ip", "pays", "compte"];
const IP_VALIDE =
  /^((25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}|[0-9a-f:]{2,45})$/i;

const nonExpire = () => ({
  [Op.or]: [{ expireLe: null }, { expireLe: { [Op.gt]: new Date() } }],
});

export const getConnexions = async (req, res) => {
  const { q, resultat, debut, fin } = req.query;
  const { lignes, meta } = await listerAvecPagination(
    TentativeConnexion,
    { page: 1, ...req.query },
    {
      where: {
        ...(resultat === "reussie" || resultat === "echec"
          ? { reussie: resultat === "reussie" }
          : {}),
        ...filtrePeriode("createdAt", debut, fin),
        ...filtreTexte(q, ["email", "ip", "pays"]),
      },
      order: [["createdAt", "DESC"]],
    },
    20,
  );
  return res.status(200).json({ ...meta, connexions: lignes });
};

export const getJournal = async (req, res) => {
  const { q, module, action, debut, fin } = req.query;
  const { lignes, meta } = await listerAvecPagination(
    JournalActivite,
    { page: 1, ...req.query },
    {
      where: {
        ...filtreValeur("module", module),
        ...filtreValeur("action", action),
        ...filtrePeriode("createdAt", debut, fin),
        ...filtreTexte(q, ["nomUtilisateur", "cible", "route"]),
      },
      order: [["createdAt", "DESC"]],
    },
    20,
  );
  return res.status(200).json({ ...meta, journal: lignes });
};

export const getBannissements = async (req, res) => {
  const { q, type, etat } = req.query;
  const etats = {
    actif: [{ actif: true }, nonExpire()],
    termine: [
      { [Op.or]: [{ actif: false }, { expireLe: { [Op.lte]: new Date() } }] },
    ],
  };
  const { lignes, meta } = await listerAvecPagination(
    Bannissement,
    { page: 1, ...req.query },
    {
      where: {
        [Op.and]: [
          ...(etats[etat] || []),
          filtreValeur("type", type, TYPES),
          filtreTexte(q, ["valeur", "libelle", "motif"]),
        ],
      },
      include: [
        {
          model: Utilisateur,
          as: "createur",
          attributes: ["idUtilisateur", "nomComplet"],
        },
      ],
      order: [["createdAt", "DESC"]],
    },
    20,
  );
  const ip = adresseIp(req);
  return res.status(200).json({
    ...meta,
    bannissements: lignes,
    moi: { ip, pays: paysDe(ip) },
  });
};

/** Contrôle la cible ; renvoie sa valeur normalisée ou un message d'erreur. */
const lireCible = async (req, type) => {
  const valeur = String(req.body?.valeur ?? "").trim();
  const ip = adresseIp(req);
  if (type === "ip") {
    const adresse = valeur.toLowerCase();
    if (!IP_VALIDE.test(adresse)) return { erreur: "Cette adresse IP est invalide." };
    if (adresse === ip) {
      return { erreur: "Vous ne pouvez pas bannir votre propre adresse IP." };
    }
    return { valeur: adresse, libelle: adresse };
  }
  if (type === "pays") {
    const code = valeur.toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return { erreur: "Choisissez un pays." };
    if (code === paysDe(ip)) {
      return {
        erreur: "Vous ne pouvez pas bannir le pays depuis lequel vous êtes connecté.",
      };
    }
    const noms = new Intl.DisplayNames(["fr"], { type: "region" });
    return { valeur: code, libelle: noms.of(code) || code };
  }
  if (type === "compte") {
    const compte = await Utilisateur.findByPk(Number(valeur) || 0);
    if (!compte) return { erreur: "Ce compte n'existe pas." };
    if (compte.idUtilisateur === req.user.idUtilisateur) {
      return { erreur: "Vous ne pouvez pas suspendre votre propre compte." };
    }
    return {
      valeur: String(compte.idUtilisateur),
      libelle: `${compte.nomComplet} (${compte.email})`.slice(0, 150),
    };
  }
  return { erreur: "Choisissez ce que vous voulez bannir." };
};

export const createBannissement = async (req, res) => {
  const { type, motif, dureeMinutes } = req.body || {};
  const { valeur, libelle, erreur } = await lireCible(req, type);
  if (erreur) return res.status(400).json({ message: erreur });

  const existant = await Bannissement.findOne({
    where: { type, valeur, actif: true, ...nonExpire() },
  });
  if (existant) {
    return res.status(409).json({ message: "Ce bannissement est déjà en vigueur." });
  }

  const minutes = Number(dureeMinutes);
  const ban = await Bannissement.create({
    type,
    valeur,
    libelle,
    motif: String(motif || "").trim().slice(0, 255) || null,
    expireLe: minutes > 0 ? new Date(Date.now() + minutes * 60000) : null,
    createdBy: req.user.idUtilisateur,
  });
  await rafraichirBannissements();
  req.actionJournal = "bannissement";
  req.cibleJournal = libelle;
  return res.status(201).json({ message: "Accès bloqué", data: ban });
};

/** Lève un bannissement tout en gardant sa trace. */
export const leverBannissement = async (req, res) => {
  const ban = await Bannissement.findByPk(req.params.id);
  if (!ban) return res.status(404).json({ message: "Bannissement introuvable." });
  await ban.update({ actif: false });
  await rafraichirBannissements();
  req.actionJournal = "levée de bannissement";
  req.cibleJournal = ban.libelle || ban.valeur;
  return res.status(200).json({ message: "Accès rétabli" });
};
