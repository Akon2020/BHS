import { Op } from "sequelize";
import { Anniversaire, DemandePriere } from "../models/index.model.js";
import {
  aujourdhui,
  bornesSemaine,
  ajouterJours,
  ecartJours,
  prochaineOccurrence,
} from "../utils/dates.js";
import { parametres } from "./parametres.service.js";

export const TYPES_ANNIVERSAIRE = ["naissance", "mariage", "ordination", "autre"];

const COMPLEMENTS = {
  naissance: "son anniversaire de naissance",
  mariage: "son anniversaire de mariage",
  ordination: "son anniversaire d'ordination",
};

export const groupesAnniversaire = () =>
  parametres("listes").groupesAnniversaire || [];

/** Ex. « son anniversaire de mariage » ou « son anniversaire (Baptême) ». */
export const complementAnniversaire = (a) =>
  COMPLEMENTS[a.type] ||
  (a.typeAutre ? `son anniversaire (${a.typeAutre})` : "son anniversaire");

const texteIntention = (a) => `Pour ${a.nom}, à l'occasion de ${complementAnniversaire(a)}.`;

/** Ajoute la prochaine date, le nombre de jours restants et l'âge fêté. */
export const enrichir = (a, reference = aujourdhui()) => {
  const prochaineDate = prochaineOccurrence(a.mois, a.jour, reference);
  return {
    ...a.toJSON(),
    prochaineDate,
    dansJours: ecartJours(aujourdhui(), prochaineDate),
    annees: a.annee ? Number(prochaineDate.slice(0, 4)) - a.annee : null,
  };
};

/**
 * Filtre par période : "aujourdhui", "semaine", "semaine_prochaine", "mois"
 * ou "30jours".
 */
export const dansPeriode = (periode) => {
  const jour = aujourdhui();
  const semaine = bornesSemaine(jour);
  const bornes = {
    aujourdhui: [jour, jour],
    semaine: [semaine.debut, semaine.fin],
    semaine_prochaine: [ajouterJours(semaine.debut, 7), ajouterJours(semaine.fin, 7)],
    mois: [`${jour.slice(0, 7)}-01`, `${jour.slice(0, 7)}-31`],
    "30jours": [jour, ajouterJours(jour, 30)],
  }[periode];
  if (!bornes) return () => true;
  return (a) => prochaineOccurrence(a.mois, a.jour, bornes[0]) <= bornes[1];
};

/**
 * Garantit une intention de prière à la prochaine date de l'anniversaire.
 * Les intentions passées sont conservées ; une intention archivée à la main
 * n'est pas recréée.
 */
export const synchroniserIntention = async (a) => {
  const jour = aujourdhui();
  const futures = await DemandePriere.findAll({
    where: { idAnniversaire: a.idAnniversaire, datePriere: { [Op.gte]: jour } },
    order: [["datePriere", "ASC"]],
  });

  if (!a.actif) {
    await Promise.all(futures.map((d) => d.destroy()));
    return null;
  }

  const valeurs = {
    intention: texteIntention(a),
    partagePublic: a.afficherPublic,
    datePriere: prochaineOccurrence(a.mois, a.jour, jour),
  };
  const [premiere, ...surplus] = futures;
  await Promise.all(surplus.map((d) => d.destroy()));
  if (premiere) return premiere.update(valeurs);

  return DemandePriere.create({
    ...valeurs,
    statut: "validee",
    source: "equipe",
    idAnniversaire: a.idAnniversaire,
  });
};

export const supprimerIntentionsFutures = (idAnniversaire) =>
  DemandePriere.destroy({
    where: { idAnniversaire, datePriere: { [Op.gte]: aujourdhui() } },
  });

/** Complète les intentions manquantes (nouvelle année, fiches anciennes). */
export const completerIntentions = async () => {
  const [fiches, futures] = await Promise.all([
    Anniversaire.findAll({ where: { actif: true } }),
    DemandePriere.findAll({
      where: {
        idAnniversaire: { [Op.ne]: null },
        datePriere: { [Op.gte]: aujourdhui() },
      },
      attributes: ["idAnniversaire"],
    }),
  ]);
  const presentes = new Set(futures.map((d) => d.idAnniversaire));
  const manquantes = fiches.filter((a) => !presentes.has(a.idAnniversaire));
  for (const a of manquantes) await synchroniserIntention(a);
  return manquantes.length;
};
