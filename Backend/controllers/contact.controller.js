import { filtreTexte, filtreValeur, listerAvecPagination } from "../utils/liste.js";
import { EMAIL, FRONT_URL, CONTACT_EMAIL } from "../config/env.js";
import transporter from "../config/nodemailer.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import { Contact, ReponseContact } from "../models/index.model.js";
import {
  confirmationReceptionEmailTemplate,
  contactReplyEmailTemplate,
} from "../utils/email.template.js";
import { formatDateForUser } from "../utils/user.utils.js";
import { notifierParEmail } from "../utils/notification.service.js";

export const getAllContacts = async (req, res, next) => {
  try {
    const { q, statut, repondu } = req.query;
    const { lignes: contacts, meta } = await listerAvecPagination(Contact, req.query, {
      where: {
        ...filtreValeur("statut", statut, ["nouveau", "lu", "traite", "archive"]),
        ...(repondu === "oui" || repondu === "non" ? { repondu: repondu === "oui" } : {}),
        ...filtreTexte(q, ["nomComplet", "email", "sujet", "message"]),
      },
      order: [["createdAt", "DESC"]],
    });
    return res
      .status(200)
      .json({ nombre: meta.total, ...meta, contactsInfo: contacts });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getContactById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const contact = await Contact.findByPk(id, {
      include: [{ model: ReponseContact, as: "reponses" }],
    });

    if (!contact) {
      return res.status(404).json({ message: "Contact non trouvé" });
    }

    return res.status(200).json({ contactInfo: contact });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getContactsByEmail = async (req, res, next) => {
  try {
    const { email } = req.params;
    const contacts = await Contact.findAll({
      where: { email },
      include: [{ model: ReponseContact, as: "reponses" }],
      order: [["createdAt", "DESC"]],
    });

    return res
      .status(200)
      .json({ nombre: contacts.length, contactsInfo: contacts });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createContact = async (req, res, next) => {
  try {
    const { nomComplet, email, sujet, message } = req.body;

    if (!nomComplet || !email || !sujet || !message) {
      return res.status(404).json({
        message: "Vous devez remplir les champs obligatoires!",
      });
    }

    if (!valideEmail(email)) {
      return res.status(400).json({ message: "Adresse email invalide" });
    }

    const nouveauContact = await Contact.create({
      nomComplet,
      email,
      sujet,
      message,
      statut: "nouveau",
      repondu: false,
      createdAt: new Date(),
    });

    const mailOptions = {
      from: `"BurningHeart IHS" <${EMAIL}>`,
      to: email,
      subject: "Confirmation de Réception de votre message",
      html: confirmationReceptionEmailTemplate(
        nouveauContact.nomComplet,
        sujet,
        FRONT_URL,
      ),
    };

    await transporter.sendMail(mailOptions, (err) => {
      if (err) {
        console.log(err);
        return res.status(400).json({
          message:
            "Erreur lors de l'envoi de l'accusé de reception mais votre message a été bien envoyé",
        });
      }
      console.log("Message envoyé et sauvegarder avec succès\nInformation");
    });

    return res.status(201).json({
      message: `${nouveauContact.nomComplet}, Votre message a été envoyé avec succès\nTrouvez une accusée de reception dans votre boîte mail`,
      data: nouveauContact,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const repondreContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { sujetReponse, messageReponse } = req.body;

    if (!sujetReponse || !messageReponse) {
      return res
        .status(400)
        .json({ message: "Sujet et message de réponse requis." });
    }

    const contact = await Contact.findByPk(id);

    if (!contact) {
      return res.status(404).json({ message: "Contact non trouvé." });
    }

    const mailOptions = {
      from: `"BurningHeart IHS" <${CONTACT_EMAIL}>`,
      to: contact.email,
      subject: sujetReponse,
      html: contactReplyEmailTemplate(
        contact.nomComplet,
        sujetReponse,
        formatDateForUser(contact.createdAt),
        contact.sujet,
        messageReponse,
      ),
    };

    await transporter.sendMail(mailOptions);

    const reponseContact = await ReponseContact.create({
      idContact: contact.idContact,
      sujetReponse,
      messageReponse,
      emailDestinataire: contact.email,
      sentAt: new Date(),
    });

    contact.repondu = true;
    contact.statut = "traite";
    await contact.save();

    // Push (additif) : au contact s'il possède un compte.
    notifierParEmail(contact.email, {
      titre: "Réponse à votre message",
      corps: sujetReponse,
      categorie: "correspondance",
      donnees: { type: "correspondance" },
    }).catch(() => {});

    return res.status(200).json({
      message: `Une réponse a été envoyée avec succès à ${contact.nomComplet}`,
      data: {
        contact,
        reponse: reponseContact,
      },
    });
  } catch (error) {
    console.error("Erreur lors de la réponse au contact :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findByPk(id);

    if (!contact) {
      return res.status(404).json({ message: "Contact non trouvé" });
    }

    await contact.destroy();

    return res.status(200).json({
      message: `Un message de ${contact.nomComplet} vient d'être supprimé avec succès`,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
