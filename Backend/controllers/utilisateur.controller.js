import { filtreTexte, filtreValeur, listerAvecPagination } from "../utils/liste.js";
import {
  Utilisateur,
  Blog,
  InscriptionEvenement,
  Commentaire,
} from "../models/index.model.js";
import { Op } from "sequelize";
import bcrypt from "bcryptjs";
import { DEFAULT_PASSWD, EMAIL, FRONT_URL } from "../config/env.js";
import { getUserWithoutPassword, strongPasswd } from "../utils/user.utils.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import { newUserEmailTemplate } from "../utils/email.template.js";
import transporter from "../config/nodemailer.js";
import { deleteFile } from "../utils/deletefile.js";

export const getAllUtilisateurs = async (req, res, next) => {
  try {
    const { q, role, activite } = req.query;
    const { lignes, meta } = await listerAvecPagination(Utilisateur, req.query, {
      where: {
        ...filtreValeur("role", role, ["admin", "editeur", "membre"]),
        ...(activite === "actif" ? { derniereConnexion: { [Op.ne]: null } } : {}),
        ...(activite === "jamais" ? { derniereConnexion: null } : {}),
        ...filtreTexte(q, ["nomComplet", "email"]),
      },
      order: [["createdAt", "DESC"]],
    });
    const usersWithoutPassword = lignes.map(getUserWithoutPassword);
    return res.status(200).json({
      nombre: meta.total,
      ...meta,
      usersInfo: usersWithoutPassword,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getSingleUtilisateur = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await Utilisateur.findByPk(id);
    if (!user) {
      return res
        .status(400)
        .json({ message: "Cet utilisateur n'existe pas dans notre système" });
    }

    // Récupérer les blogs écrits par l'utilisateur
    const blogs = await Blog.findAll({
      where: { idAuteur: id },
    });

    // Récupérer les inscriptions aux événements
    const inscriptions = await InscriptionEvenement.findAll({
      where: { idUtilisateur: id },
    });

    // Récupérer les commentaires de l'utilisateur
    const commentaires = await Commentaire.findAll({
      where: { idUtilisateur: id },
    });

    const userWithoutPassword = getUserWithoutPassword(user);

    return res.status(200).json({
      user: {
        ...userWithoutPassword,
        stats: {
          blogsEcrits: blogs.length,
          evenementsInscrits: inscriptions.length,
          commentairesEcrits: commentaires.length,
        },
        blogs: blogs.slice(0, 5),
        inscriptions: inscriptions.slice(0, 5),
        commentaires: commentaires.slice(0, 5),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getUtilisateurByEmail = async (req, res, next) => {
  try {
    const { email } = req.params;
    const user = await Utilisateur.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }
    const userWithoutPassword = getUserWithoutPassword(user);
    return res.status(200).json({ user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createUtilisateur = async (req, res, next) => {
  try {
    const { nomComplet, email, role } = req.body;
    const avatar = req.file ? req.file.path : null;

    if (!nomComplet || !email) {
      return res.status(400).json({
        message: "Nom complet, et l'email sont requis",
      });
    }

    if (!valideEmail(email)) {
      return res
        .status(401)
        .json({ message: "Entrez une adresse mail valide" });
    }

    const userExist = await Utilisateur.findOne({
      where: {
        [Op.or]: [{ nomComplet }, { email }],
      },
    });

    if (userExist) {
      return res.status(400).json({
        message: "Cet utilisateur a déjà un compte",
      });
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWD, salt);

    const newUser = await Utilisateur.create({
      nomComplet,
      email,
      password: hashedPassword,
      role,
      avatar,
      dateInscription: new Date(),
    });

    let mailEnvoye = true;
    try {
      const mailOptions = {
        from: `"BurningHeart IHS" <${EMAIL}>`,
        to: email,
        subject: "Bienvenue dans BurningHeart",
        html: newUserEmailTemplate(
          nomComplet,
          email,
          DEFAULT_PASSWD,
          FRONT_URL,
        ),
      };
      await transporter.sendMail(mailOptions);
    } catch (mailError) {
      console.error("Erreur lors de l'envoi du mail :", mailError.message);
      mailEnvoye = false;
    }

    const userWithoutPassword = getUserWithoutPassword(newUser);

    return res.status(201).json({
      message: `L'utilisateur ${nomComplet} a été créé avec succès`,
      emailStatus: mailEnvoye
        ? "E-mail de bienvenue envoyé"
        : "L'utilisateur a été enregistré, mais le mail de bienvenue n'a pas pu être envoyé",
      data: userWithoutPassword,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

const ROLES = ["admin", "editeur", "membre"];

export const updateUtilisateur = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Un non-admin ne peut modifier que son propre compte.
    const estAdmin = req.user?.role === "admin";
    if (!estAdmin && req.user?.idUtilisateur !== Number(id)) {
      if (req.file) await deleteFile(req.file.path);
      return res
        .status(403)
        .json({ message: "Vous ne pouvez modifier que votre propre profil." });
    }

    const user = await Utilisateur.findByPk(id);

    if (!user) {
      if (req.file) await deleteFile(req.file.path);
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    // Seul un admin peut changer un rôle.
    const champsModifiables = estAdmin
      ? ["nomComplet", "email", "role"]
      : ["nomComplet", "email"];
    const donneesAMettreAJour = {};

    if (estAdmin && req.body.role !== undefined && !ROLES.includes(req.body.role)) {
      if (req.file) await deleteFile(req.file.path);
      return res.status(400).json({ message: "Rôle invalide" });
    }

    champsModifiables.forEach((champ) => {
      if (req.body[champ] !== undefined) {
        donneesAMettreAJour[champ] = req.body[champ];
      }
    });

    if (req.file) {
      if (user.avatar) {
        await deleteFile(user.avatar);
      }
      donneesAMettreAJour.avatar = req.file.path;
    }

    const utilisateurModifie = await user.update(donneesAMettreAJour);

    const safeUser = getUserWithoutPassword(utilisateurModifie);

    return res.status(200).json({
      message: `Les données de l'utilisateur ${user.nomComplet} ont été modifiées avec succès`,
      data: safeUser,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateUtilisateurPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { oldPassword, newPassword, confirmNewPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ message: "Tous les champs sont requis" });
    }

    if (!strongPasswd(newPassword)) {
      return res.status(401).json({
        message:
          "Le mot de passe doit être de 6 caractères au mininum et doit contenir au moins:\n- 1 lettre\n-1 chiffre\n- 1 symbole",
      });
    }

    if (newPassword !== confirmNewPassword) {
      return res
        .status(400)
        .json({ message: "Les nouveaux mots de passe ne correspondent pas" });
    }

    if (oldPassword === newPassword) {
      return res.status(400).json({
        message: "Choisissez un nouveau mot de passe différent de l'ancien",
      });
    }

    const user = await Utilisateur.findByPk(id);

    if (!user) {
      return res.status(404).json({ message: "Utilisateur non trouvé" });
    }

    const passwordCorrect = await bcrypt.compare(oldPassword, user.password);

    if (!passwordCorrect) {
      return res.status(401).json({ message: "Ancien mot de passe incorrect" });
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await Utilisateur.update(
      { password: hashedPassword },
      { where: { idUtilisateur: id } },
    );

    return res
      .status(200)
      .json({ message: "Mot de passe mis à jour avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteUtilisateur = async (req, res, next) => {
  try {
    const { id } = req.params;

    const userExist = await Utilisateur.findByPk(id);

    if (!userExist) {
      return res
        .status(404)
        .json({ message: "Cet utilisateur n'exite pas dans notre système" });
    }

    if (userExist) {
      await deleteFile(userExist.avatar);
    }

    await userExist.destroy();

    return res.status(200).json({
      message: `L'utilisateur ${userExist.nomComplet} a été supprimé avec succès`,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
