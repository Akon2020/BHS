import { filtreTexte, filtreValeur, listerAvecPagination } from "../utils/liste.js";
import { EMAIL, FRONT_URL } from "../config/env.js";
import transporter from "../config/nodemailer.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import { Abonne, NewsletterAbonne, Newsletter } from "../models/index.model.js";
import { jetonValide, lienDesinscription } from "../utils/desinscription.js";
import { newsletterSubscriptionConfirmationTemplate } from "../utils/email.template.js";

export const getAllAbonnes = async (req, res, next) => {
  try {
    const { q, statut } = req.query;
    const { lignes: abonnes, meta } = await listerAvecPagination(Abonne, req.query, {
      where: {
        ...filtreValeur("statut", statut, ["actif", "inactif", "desabonne"]),
        ...filtreTexte(q, ["nomComplet", "email"]),
      },
      order: [["dateAbonnement", "DESC"]],
    });
    return res.status(200).json({ nombre: meta.total, ...meta, abonnes });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getAllActifAbonnes = async (_, res, next) => {
  try {
    const abonnes = await Abonne.findAll({
      where: { statut: "actif" },
      order: [["dateAbonnement", "DESC"]],
    });
    return res.status(200).json({ nombre: abonnes.length, abonnes });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getSingleAbonne = async (req, res, next) => {
  try {
    const { id } = req.params;

    const abonne = await Abonne.findByPk(id, {
      include: [
        {
          model: NewsletterAbonne,
          as: "receptions",
          attributes: ["idNewsletterAbonne", "statut", "dateEnvoi"],
          include: [
            {
              model: Newsletter,
              as: "newsletter",
              attributes: [
                "idNewsletter",
                "titreInterne",
                "objetMail",
                "dateEnvoi",
              ],
            },
          ],
        },
      ],
    });

    if (!abonne) {
      return res.status(404).json({ message: "Abonné introuvable" });
    }

    const totalReceptions = abonne.receptions?.length || 0;
    const totalRecues =
      abonne.receptions?.filter((reception) => reception.statut === "envoye")
        .length || 0;

    return res.status(200).json({
      abonne,
      stats: {
        totalReceptions,
        totalRecues,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const subscribeNewsletter = async (req, res, next) => {
  try {
    const { nomComplet, email } = req.body;

    if (!nomComplet || !email) {
      return res.status(404).json({
        message: "Vous devez remplir les champs obligatoires!",
      });
    }

    if (!valideEmail(email)) {
      return res.status(400).json({ message: "Adresse email invalide" });
    }

    const dejaInscrit = await Abonne.findOne({ where: { email } });

    if (dejaInscrit?.statut === "actif")
      return res
        .status(400)
        .json({ message: "Vous vous êtes déjà abonné(e) à la newsletter" });

    const valeurs = {
      nomComplet,
      email,
      statut: "actif",
      dateAbonnement: new Date(),
      dateDesabonnement: null,
    };
    // Une personne désabonnée peut revenir.
    const nouveauAbonne = dejaInscrit
      ? await dejaInscrit.update(valeurs)
      : await Abonne.create(valeurs);

    const mailOptions = {
      from: `"BurningHeart IHS" <${EMAIL}>`,
      to: email,
      subject: "Confirmation d'abonnement à la newsletter",
      html: newsletterSubscriptionConfirmationTemplate(
        nouveauAbonne.nomComplet,
        `${FRONT_URL}/blog`,
      ),
    };

    await transporter.sendMail(mailOptions, (err) => {
      if (err) {
        return res.status(400).json({
          message:
            "Erreur lors de l'envoi de l'accusé de reception mais vous avez été bien abonné",
        });
      }
    });

    return res.status(201).json({
      message: `${nouveauAbonne.nomComplet}, Votre abonnement a été envoyé avec succès\nTrouvez une accusée de reception dans votre boîte mail`,
      data: nouveauAbonne,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

/** « ma***@exemple.org » : assez pour se reconnaître, sans exposer l'adresse. */
const masquerEmail = (email) =>
  email.replace(/^(.{1,2})[^@]*/, (_, debut) => `${debut}***`);

/** Abonné désigné par un lien signé, ou null si le lien n'est pas valable. */
const abonneDuLien = async (req) => {
  const { id } = req.params;
  const jeton = req.query.jeton || req.body?.jeton;
  return jetonValide(id, jeton) ? Abonne.findByPk(Number(id)) : null;
};

const LIEN_INVALIDE = "Ce lien de désinscription n'est pas valable.";

export const getDesinscription = async (req, res) => {
  const abonne = await abonneDuLien(req);
  if (!abonne) return res.status(404).json({ message: LIEN_INVALIDE });
  return res.status(200).json({
    email: masquerEmail(abonne.email),
    abonne: abonne.statut === "actif",
  });
};

// Aussi appelé par le bouton « Se désabonner » des messageries. `retablir`
// annule une désinscription faite par erreur.
export const desinscrire = async (req, res) => {
  const abonne = await abonneDuLien(req);
  if (!abonne) return res.status(404).json({ message: LIEN_INVALIDE });

  const retablir = req.body?.retablir === true;
  if (retablir !== (abonne.statut === "actif")) {
    await abonne.update(
      retablir
        ? { statut: "actif", dateDesabonnement: null }
        : { statut: "desabonne", dateDesabonnement: new Date() },
    );
  }
  return res.status(200).json({
    message: retablir
      ? "Votre abonnement est rétabli."
      : "Vous êtes désabonné(e).",
    email: masquerEmail(abonne.email),
    abonne: retablir,
  });
};

// Dernier lien envoyé à chaque abonné, pour ne pas inonder sa boîte.
const derniersLiens = new Map();
const DELAI_LIEN = 10 * 60 * 1000;

/**
 * Envoie un nouveau lien de désinscription (anciens emails). La réponse est la
 * même que l'adresse soit abonnée ou non.
 */
export const envoyerLienDesinscription = async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!valideEmail(email)) {
    return res.status(400).json({ message: "Adresse email invalide" });
  }
  const abonne = await Abonne.findOne({ where: { email, statut: "actif" } });
  const dernier = derniersLiens.get(abonne?.idAbonne) || 0;
  if (abonne && Date.now() - dernier > DELAI_LIEN) {
    derniersLiens.set(abonne.idAbonne, Date.now());
    // Non attendu : la durée de la réponse ne doit rien révéler.
    transporter
      .sendMail({
        from: `"BurningHeart IHS" <${EMAIL}>`,
        to: abonne.email,
        subject: "Votre lien de désinscription",
        html: `
          <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#333333;max-width:560px;margin:0 auto;padding:24px;">
            <p>Bonjour,</p>
            <p>Vous avez demandé à ne plus recevoir nos emails. Cliquez sur ce bouton, puis confirmez.</p>
            <p><a href="${lienDesinscription(abonne.idAbonne)}" style="background-color:#a42223;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:bold;display:inline-block;">Me désabonner</a></p>
            <p>Si vous n'avez rien demandé, ignorez ce message : votre abonnement ne change pas.</p>
          </div>`,
      })
      .catch((e) => {
        derniersLiens.delete(abonne.idAbonne);
        console.error("Erreur lien de désinscription :", e.message);
      });
  }
  return res.status(200).json({
    message: "Si cette adresse est abonnée, un lien vient de lui être envoyé.",
  });
};

export const updateAbonne = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nomComplet, email } = req.body;

    const abonne = await Abonne.findByPk(id);

    if (!abonne) {
      return res.status(404).json({ message: "Abonné introuvable" });
    }

    if (!nomComplet?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: "Le nom complet et l'adresse email sont requis",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!valideEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Adresse email invalide" });
    }

    const existingAbonne = await Abonne.findOne({
      where: { email: normalizedEmail },
    });
    if (existingAbonne && existingAbonne.idAbonne !== Number(id)) {
      return res
        .status(400)
        .json({
          message: "Cette adresse email est déjà utilisée par un autre abonné",
        });
    }

    await abonne.update({
      nomComplet: nomComplet.trim(),
      email: normalizedEmail,
    });

    return res.status(200).json({
      message: "Abonné mis à jour avec succès",
      data: abonne,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteAbonne = async (req, res, next) => {
  try {
    const { id } = req.params;

    const abonne = await Abonne.findByPk(id);

    if (!abonne) {
      return res.status(404).json({ message: "Abonné introuvable" });
    }

    await NewsletterAbonne.destroy({ where: { idAbonne: id } });
    await abonne.destroy();

    return res.status(200).json({
      message: "Abonné supprimé avec succès",
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
