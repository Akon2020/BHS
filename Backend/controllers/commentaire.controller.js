import { filtreTexte, filtreValeur, listerAvecPagination } from "../utils/liste.js";
import { Commentaire, Utilisateur, Blog } from "../models/index.model.js";
import {
  notifierUtilisateurs,
  notifierParEmail,
} from "../utils/notification.service.js";
// import { Op } from "sequelize";

// Notifie l'auteur du commentaire parent qu'une réponse a été publiée.
const notifierReponseParent = async (reponse) => {
  try {
    if (!reponse?.idCommentaireParent) return;
    const parent = await Commentaire.findByPk(reponse.idCommentaireParent);
    if (!parent) return;
    const blog = await Blog.findByPk(reponse.idBlog, { attributes: ["slug"] });
    const payload = {
      titre: "Nouvelle réponse à votre commentaire",
      corps: reponse.contenu?.slice(0, 120) ?? "",
      categorie: "systeme",
      donnees: blog?.slug ? { type: "blog", slug: blog.slug } : { type: "blog" },
    };
    if (parent.idUtilisateur) {
      await notifierUtilisateurs([parent.idUtilisateur], payload);
    } else {
      await notifierParEmail(parent.email, payload);
    }
  } catch (err) {
    console.error("Erreur notifierReponseParent :", err.message);
  }
};

export const getAllCommentaires = async (req, res, next) => {
  try {
    const { q, statut } = req.query;
    const { lignes: commentaires, meta } = await listerAvecPagination(Commentaire, req.query, {
      where: {
        ...filtreValeur("statut", statut, ["attente", "approuve", "rejete", "spam"]),
        ...filtreTexte(q, ["nomComplet", "email", "contenu"]),
      },
      include: [
        { model: Blog, as: "blog", attributes: ["idBlog", "titre", "slug"] },
        {
          model: Utilisateur,
          as: "utilisateur",
          attributes: ["nomComplet", "avatar"],
        },
        { model: Commentaire, as: "reponses" },
      ],
      order: [["dateCommentaire", "DESC"]],
    });

    return res.status(200).json({ ...meta, commentaires });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getCommentairesParBlog = async (req, res, next) => {
  try {
    const { idBlog } = req.params;
    const { includeAll } = req.query; // Query param pour inclure tous les commentaires

    let query;

    if (includeAll) {
      // Pour l'admin: retourne TOUS les commentaires (incluant ceux en attente)
      query = Commentaire.findAll({
        where: { idBlog },
        include: [
          {
            model: Commentaire,
            as: "reponses",
            include: [
              {
                model: Utilisateur,
                as: "utilisateur",
                attributes: ["nomComplet", "avatar"],
              },
            ],
          },
          {
            model: Utilisateur,
            as: "utilisateur",
            attributes: ["nomComplet", "avatar"],
          },
        ],
        order: [["dateCommentaire", "DESC"]],
      });
    } else {
      // Pour le public: retourne seulement les commentaires approuvés
      query = Commentaire.scope(["approuves", "racine"]).findAll({
        where: { idBlog },
        include: [
          {
            model: Commentaire,
            as: "reponses",
            include: [
              {
                model: Utilisateur,
                as: "utilisateur",
                attributes: ["nomComplet", "avatar"],
              },
            ],
          },
          {
            model: Utilisateur,
            as: "utilisateur",
            attributes: ["nomComplet", "avatar"],
          },
        ],
        order: [["dateCommentaire", "DESC"]],
      });
    }

    const commentaires = await query;

    return res.status(200).json({ total: commentaires.length, commentaires });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createCommentaire = async (req, res, next) => {
  try {
    const {
      idBlog,
      idUtilisateur = null,
      idCommentaireParent = null,
      nomComplet,
      email,
      siteWeb,
      contenu,
      ipAddress,
      userAgent,
    } = req.body;

    if (!idBlog || !nomComplet || !email || !contenu) {
      return res.status(400).json({
        message:
          "Champs obligatoires manquants : idBlog, nomComplet, email, contenu",
      });
    }

    const nouveauCommentaire = await Commentaire.create({
      idBlog,
      idUtilisateur,
      idCommentaireParent,
      nomComplet,
      email,
      siteWeb,
      contenu,
      statut: "attente",
      typeCommentaire: idUtilisateur ? "utilisateur" : "visiteur",
      ipAddress: ipAddress || req.ip,
      userAgent: userAgent || req.headers["user-agent"],
    });

    return res.status(201).json({
      message: "Commentaire envoyé et en attente de modération",
      data: nouveauCommentaire,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const modererCommentaire = async (req, res, next) => {
  try {
    const { id } = req.params;
    // "refuse" : ancien libellé encore envoyé par certains clients.
    const statut = req.body.statut === "refuse" ? "rejete" : req.body.statut;
    if (!["attente", "approuve", "rejete", "spam"].includes(statut)) {
      return res.status(400).json({ message: "Statut invalide" });
    }

    const commentaire = await Commentaire.findByPk(id);
    if (!commentaire)
      return res.status(404).json({ message: "Commentaire non trouvé" });

    const etaitApprouve = commentaire.statut === "approuve";
    commentaire.statut = statut;
    commentaire.modereBy = req.user?.idUtilisateur || null;
    commentaire.dateModeration = new Date();
    await commentaire.save();

    // Push (additif) : à l'approbation d'une réponse, on prévient l'auteur du parent.
    if (statut === "approuve" && !etaitApprouve && commentaire.idCommentaireParent) {
      notifierReponseParent(commentaire).catch(() => {});
    }

    return res
      .status(200)
      .json({ message: "Commentaire modéré avec succès", commentaire });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la modération" });
    next(error);
  }
};

export const deleteCommentaire = async (req, res, next) => {
  try {
    const { id } = req.params;
    const commentaire = await Commentaire.findByPk(id);

    if (!commentaire)
      return res.status(404).json({ message: "Commentaire non trouvé" });

    await commentaire.destroy();

    return res
      .status(200)
      .json({ message: "Commentaire supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la suppression" });
    next(error);
  }
};

export const getReponses = async (req, res, next) => {
  try {
    const { id } = req.params;

    const reponses = await Commentaire.findAll({
      where: { idCommentaireParent: id },
      include: [
        {
          model: Utilisateur,
          as: "utilisateur",
          attributes: ["nomComplet", "avatar"],
        },
      ],
      order: [["dateCommentaire", "ASC"]],
    });

    return res.status(200).json({ total: reponses.length, reponses });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
