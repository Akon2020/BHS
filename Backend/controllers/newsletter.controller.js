import db from "../database/db.js";
import { filtreTexte } from "../utils/liste.js";
import {
  Newsletter,
  NewsletterAbonne,
  Abonne,
  Utilisateur,
} from "../models/index.model.js";
import { demarrerEnvoi, envoiEnCours } from "../services/newsletter.service.js";

/** Contrôle l'état demandé : brouillon, ou programmé à une date à venir. */
const lireProgrammation = ({ statut, dateProgrammee }) => {
  if (statut !== "programme") {
    return { valeurs: { statut: "brouillon", dateProgrammee: null } };
  }
  const date = new Date(dateProgrammee || NaN);
  if (Number.isNaN(date.getTime())) {
    return { erreur: "Choisissez la date et l'heure d'envoi." };
  }
  if (date <= new Date()) {
    return { erreur: "La date d'envoi est déjà passée." };
  }
  return { valeurs: { statut, dateProgrammee: date } };
};

export const getAllNewsletters = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, statut } = req.query;

    const where = {
      ...(statut ? { statut } : {}),
      ...filtreTexte(req.query.q, ["titreInterne", "objetMail"]),
    };

    const newsletters = await Newsletter.findAndCountAll({
      where,
      attributes: {
        exclude: ["contenu"],
        include: [
          [
            db.literal(
              "(SELECT COUNT(*) FROM newslettersabonnes AS n WHERE n.idNewsletter = Newsletter.idNewsletter AND n.statut = 'envoye')",
            ),
            "destinataires",
          ],
        ],
      },
      include: [
        {
          model: Utilisateur,
          as: "redacteur",
          attributes: ["idUtilisateur", "nomComplet", "email"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: Number(limit),
      offset: (page - 1) * limit,
    });

    res.status(200).json({
      total: newsletters.count,
      page: Number(page),
      pages: Math.ceil(newsletters.count / limit),
      data: newsletters.rows,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getSingleNewsletter = async (req, res, next) => {
  try {
    const { id } = req.params;

    const newsletter = await Newsletter.findByPk(id, {
      include: [
        { model: Utilisateur, as: "redacteur", attributes: ["idUtilisateur", "nomComplet", "email"] },
        {
          model: NewsletterAbonne,
          as: "envois",
          include: [{ model: Abonne, as: "abonne" }],
        },
      ],
    });

    if (!newsletter) {
      return res.status(404).json({ message: "Newsletter introuvable" });
    }

    res.status(200).json(newsletter);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getNewsletterStats = async (req, res, next) => {
  try {
    const { id } = req.params;

    const total = await NewsletterAbonne.count({ where: { idNewsletter: id } });
    const envoye = await NewsletterAbonne.count({
      where: { idNewsletter: id, statut: "envoye" },
    });
    const echec = await NewsletterAbonne.count({
      where: { idNewsletter: id, statut: "echec" },
    });

    res.status(200).json({
      total,
      envoye,
      echec,
      tauxSucces: total ? ((envoye / total) * 100).toFixed(2) : 0,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createNewsletter = async (req, res, next) => {
  try {
    const {
      titreInterne,
      objetMail,
      contenu,
    } = req.body;

    const userId = req.user?.idUtilisateur;

    if (!titreInterne || !objetMail || !contenu || !userId) {
      return res.status(400).json({
        message: "Champs obligatoires manquants",
      });
    }

    const { valeurs, erreur } = lireProgrammation(req.body);
    if (erreur) return res.status(400).json({ message: erreur });

    const newsletter = await Newsletter.create({
      titreInterne,
      objetMail,
      contenu,
      ...valeurs,
      writedBy: userId,
    });

    return res.status(201).json({
      message: "Newsletter créée avec succès",
      data: newsletter,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateNewsletter = async (req, res, next) => {
  try {
    const { id } = req.params;

    const newsletter = await Newsletter.findByPk(id);
    if (!newsletter) {
      return res.status(404).json({ message: "Newsletter introuvable" });
    }

    if (newsletter.statut === "envoye") {
      return res.status(400).json({
        message: "Impossible de modifier une newsletter déjà envoyée",
      });
    }

    if (envoiEnCours(newsletter)) {
      return res.status(409).json({
        message: "L'envoi est en cours, la newsletter ne peut plus être modifiée.",
      });
    }

    const modifications = {};
    for (const champ of ["titreInterne", "objetMail", "contenu"]) {
      if (req.body[champ] === undefined) continue;
      if (!String(req.body[champ]).trim()) {
        return res.status(400).json({ message: "Champs obligatoires manquants" });
      }
      modifications[champ] = req.body[champ];
    }
    if (req.body.statut !== undefined || req.body.dateProgrammee !== undefined) {
      const { valeurs, erreur } = lireProgrammation({
        statut: newsletter.statut,
        ...req.body,
      });
      if (erreur) return res.status(400).json({ message: erreur });
      Object.assign(modifications, valeurs);
    }
    await newsletter.update(modifications);

    res.status(200).json({
      message: "Newsletter mise à jour",
      data: newsletter,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const sendNewsletter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const newsletter = await Newsletter.findByPk(id);
    if (!newsletter) {
      return res.status(404).json({ message: "Newsletter introuvable" });
    }

    const result = await demarrerEnvoi(newsletter);
    if (!result.started) {
      const map = {
        deja_envoye: [400, "Newsletter déjà envoyée"],
        en_cours: [409, "Un envoi est déjà en cours pour cette newsletter."],
        aucun_abonne: [400, "Aucun abonné actif."],
      };
      const [code, message] = map[result.reason] || [400, "Envoi impossible"];
      return res.status(code).json({ message });
    }

    return res
      .status(202)
      .json({ message: "Envoi démarré", total: result.total });
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

// Progression de l'envoi (polling).
export const getNewsletterProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const newsletter = await Newsletter.findByPk(id, {
      attributes: ["idNewsletter", "statut"],
    });
    if (!newsletter) {
      return res.status(404).json({ message: "Newsletter introuvable" });
    }

    const rows = await NewsletterAbonne.findAll({
      where: { idNewsletter: id },
      attributes: ["statut"],
    });
    const total = rows.length;
    const envoye = rows.filter((r) => r.statut === "envoye").length;
    const echec = rows.filter((r) => r.statut === "echec").length;
    const attente = rows.filter((r) => r.statut === "attente").length;
    const traite = envoye + echec;
    const pourcentage = total > 0 ? Math.round((traite / total) * 100) : 0;
    const statut =
      newsletter.statut === "envoye"
        ? "termine"
        : attente > 0
          ? "en_cours"
          : total > 0
            ? "termine"
            : "inconnu";

    return res
      .status(200)
      .json({ total, envoye, echec, attente, traite, pourcentage, statut });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteNewsletter = async (req, res, next) => {
  try {
    const { id } = req.params;

    const newsletter = await Newsletter.findByPk(id);
    if (!newsletter) {
      return res.status(404).json({ message: "Newsletter introuvable" });
    }

    if (envoiEnCours(newsletter)) {
      return res.status(409).json({
        message: "L'envoi est en cours, la newsletter ne peut pas être supprimée.",
      });
    }

    await NewsletterAbonne.destroy({ where: { idNewsletter: id } });
    await newsletter.destroy();

    res.status(200).json({ message: "Newsletter supprimée avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
