import { Op } from "sequelize";
import { EntreeCalendrier, Utilisateur } from "../models/index.model.js";

const VISIBILITES = ["personnel", "equipe"];

/** Une entrée personnelle n'est modifiable que par son auteur. */
const entreeAccessible = async (req, res) => {
  const entree = await EntreeCalendrier.findByPk(req.params.id);
  const estAuteur = entree?.createdBy === req.user.idUtilisateur;
  // Même réponse que pour une entrée absente : son existence reste privée.
  if (!entree || (entree.visibilite === "personnel" && !estAuteur)) {
    res.status(404).json({ message: "Entrée introuvable." });
    return null;
  }
  if (!estAuteur && req.user.role !== "admin") {
    res.status(403).json({
      message: "Seul l'auteur ou un administrateur peut modifier cette entrée.",
    });
    return null;
  }
  return entree;
};

/* -------------------------------- CRUD -------------------------------- */

export const getEntrees = async (req, res, next) => {
  try {
    const entrees = await EntreeCalendrier.findAll({
      where: {
        [Op.or]: [
          { visibilite: "equipe" },
          { createdBy: req.user.idUtilisateur },
        ],
      },
      include: [
        {
          model: Utilisateur,
          as: "createur",
          attributes: ["idUtilisateur", "nomComplet"],
        },
      ],
      order: [
        ["date", "ASC"],
        ["heureDebut", "ASC"],
      ],
    });
    return res.status(200).json({ nombre: entrees.length, entrees });
  } catch (error) {
    console.error("Erreur récupération entrées calendrier :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createEntree = async (req, res, next) => {
  try {
    const { titre, description, date, heureDebut, heureFin, lieu, journeeEntiere, visibilite } =
      req.body;

    if (!titre || !titre.trim() || !date) {
      return res
        .status(400)
        .json({ message: "Le titre et la date sont requis." });
    }

    const allDay = journeeEntiere === true || journeeEntiere === "true";

    const entree = await EntreeCalendrier.create({
      titre: titre.trim(),
      description: description?.trim() || null,
      date,
      heureDebut: allDay ? null : heureDebut || null,
      heureFin: allDay ? null : heureFin || null,
      lieu: lieu?.trim() || null,
      journeeEntiere: allDay,
      visibilite: VISIBILITES.includes(visibilite) ? visibilite : "personnel",
      createdBy: req.user.idUtilisateur,
    });

    return res.status(201).json({ message: "Entrée ajoutée", data: entree });
  } catch (error) {
    console.error("Erreur création entrée calendrier :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateEntree = async (req, res, next) => {
  try {
    const entree = await entreeAccessible(req, res);
    if (!entree) return;

    const { titre, description, date, heureDebut, heureFin, lieu, journeeEntiere, visibilite } =
      req.body;

    if (VISIBILITES.includes(visibilite)) entree.visibilite = visibilite;
    if (titre !== undefined) entree.titre = titre.trim();
    if (description !== undefined) entree.description = description?.trim() || null;
    if (date !== undefined) entree.date = date;
    if (lieu !== undefined) entree.lieu = lieu?.trim() || null;

    if (journeeEntiere !== undefined) {
      entree.journeeEntiere =
        journeeEntiere === true || journeeEntiere === "true";
    }
    if (entree.journeeEntiere) {
      entree.heureDebut = null;
      entree.heureFin = null;
    } else {
      if (heureDebut !== undefined) entree.heureDebut = heureDebut || null;
      if (heureFin !== undefined) entree.heureFin = heureFin || null;
    }

    await entree.save();
    return res.status(200).json({ message: "Entrée mise à jour", data: entree });
  } catch (error) {
    console.error("Erreur maj entrée calendrier :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteEntree = async (req, res, next) => {
  try {
    const entree = await entreeAccessible(req, res);
    if (!entree) return;
    await entree.destroy();
    return res.status(200).json({ message: "Entrée supprimée" });
  } catch (error) {
    console.error("Erreur suppression entrée calendrier :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
