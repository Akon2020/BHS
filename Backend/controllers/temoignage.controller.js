import { Temoignage } from "../models/index.model.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import { deleteFile } from "../utils/deletefile.js";
import {
  filtreTexte,
  filtreValeur,
  listerAvecPagination,
} from "../utils/liste.js";
import { notifierParRole } from "../utils/notification.service.js";

const STATUTS = ["en_attente", "publie", "brouillon", "refuse"];
const statutValide = (s) => (STATUTS.includes(s) ? s : "brouillon");

// Dépôt par un visiteur : publié seulement après relecture par l'équipe.
export const deposerTemoignage = async (req, res) => {
  const refuser = async (message) => {
    if (req.file) await deleteFile(req.file.path);
    return res.status(400).json({ message });
  };
  // Champ piège anti-robot : invisible pour les visiteurs.
  if (req.body.siteWeb) {
    if (req.file) await deleteFile(req.file.path);
    return res.status(201).json({ message: "Merci pour votre témoignage." });
  }
  const texte = (v, max) => String(v || "").trim().slice(0, max);
  const auteur = texte(req.body.auteur, 150);
  const email = texte(req.body.email, 150);
  const contenu = texte(req.body.contenu, 2000);
  if (auteur.length < 2) return refuser("Indiquez votre nom.");
  if (email && !valideEmail(email)) return refuser("Adresse email invalide.");
  if (contenu.length < 20) {
    return refuser("Votre témoignage doit contenir au moins 20 caractères.");
  }
  if (req.body.accord !== "true" && req.body.accord !== true) {
    return refuser("Votre accord est nécessaire pour publier ce témoignage.");
  }

  const temoignage = await Temoignage.create({
    auteur,
    fonction: texte(req.body.fonction, 150) || null,
    email: email || null,
    contenu,
    photo: req.file ? req.file.path : null,
    statut: "en_attente",
    source: "public",
  });
  notifierParRole(["admin", "editeur"], {
    titre: "Nouveau témoignage à relire",
    corps: `${auteur} a partagé un témoignage.`,
    categorie: "systeme",
    donnees: { type: "temoignage", id: temoignage.idTemoignage },
  }).catch(() => {});
  return res.status(201).json({
    message:
      "Merci ! Votre témoignage a été transmis à l'équipe et sera publié après relecture.",
  });
};

// Liste publique : témoignages publiés uniquement, triés par ordre puis date.
export const getTemoignagesPublic = async (req, res, next) => {
  try {
    const temoignages = await Temoignage.findAll({
      where: { statut: "publie" },
      attributes: { exclude: ["email", "createdBy"] },
      order: [
        ["ordre", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
    return res.status(200).json({ nombre: temoignages.length, temoignages });
  } catch (error) {
    console.error("Erreur lors de la récupération des témoignages :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

// Liste admin : tous les témoignages.
export const getTemoignages = async (req, res, next) => {
  try {
    const { q, statut, source } = req.query;
    const { lignes, meta } = await listerAvecPagination(Temoignage, req.query, {
      where: {
        ...filtreValeur("statut", statut, STATUTS),
        ...filtreValeur("source", source, ["admin", "public"]),
        ...filtreTexte(q, ["auteur", "fonction", "contenu"]),
      },
      order: [
        ["ordre", "ASC"],
        ["createdAt", "DESC"],
      ],
    });
    return res
      .status(200)
      .json({ nombre: meta.total, ...meta, temoignages: lignes });
  } catch (error) {
    console.error("Erreur lors de la récupération des témoignages :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getTemoignageById = async (req, res, next) => {
  try {
    const temoignage = await Temoignage.findByPk(req.params.id);
    if (!temoignage) {
      return res.status(404).json({ message: "Témoignage introuvable" });
    }
    return res.status(200).json({ temoignage });
  } catch (error) {
    console.error("Erreur lors de la récupération du témoignage :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createTemoignage = async (req, res, next) => {
  try {
    const { auteur, fonction, contenu, statut, ordre } = req.body;

    if (!auteur || !contenu) {
      return res
        .status(400)
        .json({ message: "L'auteur et le contenu sont requis." });
    }

    const temoignage = await Temoignage.create({
      auteur,
      fonction: fonction || null,
      contenu,
      photo: req.file ? req.file.path : null,
      statut: statutValide(statut),
      ordre: Number(ordre) || 0,
      createdBy: req.user?.idUtilisateur || null,
    });

    return res
      .status(201)
      .json({ message: "Témoignage créé avec succès", data: temoignage });
  } catch (error) {
    console.error("Erreur lors de la création du témoignage :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateTemoignage = async (req, res, next) => {
  try {
    const temoignage = await Temoignage.findByPk(req.params.id);
    if (!temoignage) {
      return res.status(404).json({ message: "Témoignage introuvable" });
    }

    const { auteur, fonction, contenu, statut, ordre } = req.body;

    if (auteur !== undefined) temoignage.auteur = auteur;
    if (fonction !== undefined) temoignage.fonction = fonction || null;
    if (contenu !== undefined) temoignage.contenu = contenu;
    if (statut !== undefined)
      temoignage.statut = statutValide(statut);
    if (ordre !== undefined) temoignage.ordre = Number(ordre) || 0;
    if (req.file) temoignage.photo = req.file.path;

    await temoignage.save();

    return res
      .status(200)
      .json({ message: "Témoignage mis à jour", data: temoignage });
  } catch (error) {
    console.error("Erreur lors de la mise à jour du témoignage :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteTemoignage = async (req, res, next) => {
  try {
    const temoignage = await Temoignage.findByPk(req.params.id);
    if (!temoignage) {
      return res.status(404).json({ message: "Témoignage introuvable" });
    }
    await deleteFile(temoignage.photo);
    await temoignage.destroy();
    return res.status(200).json({ message: "Témoignage supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression du témoignage :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
