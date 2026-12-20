import { mentionDesinscription } from "../utils/desinscription.js";
import { Op } from "sequelize";
import {
  Anniversaire,
  Abonne,
  Utilisateur,
} from "../models/index.model.js";
import transporter from "../config/nodemailer.js";
import { EMAIL } from "../config/env.js";
import {
  birthdayAlertTemplate,
  birthdayReminderTemplate,
} from "../utils/anniversaire-email.template.js";
import {
  notifierTous,
  notifierParRole,
} from "../utils/notification.service.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import { filtreTexte, filtreValeur, lirePagination } from "../utils/liste.js";
import {
  TYPES_ANNIVERSAIRE,
  completerIntentions,
  dansPeriode,
  enrichir,
  groupesAnniversaire,
  supprimerIntentionsFutures,
  synchroniserIntention,
} from "../services/anniversaire.service.js";

/* -------------------------------- CRUD -------------------------------- */

export const getAnniversaires = async (req, res, next) => {
  try {
    const { q, mois, periode, groupe, type, actif, tri } = req.query;
    const fiches = await Anniversaire.findAll({
      where: {
        ...filtreTexte(q, ["nom", "email", "typeAutre", "note"]),
        ...filtreValeur("mois", mois),
        ...filtreValeur("groupe", groupe),
        ...filtreValeur("type", type, TYPES_ANNIVERSAIRE),
        ...(actif === "oui" || actif === "non" ? { actif: actif === "oui" } : {}),
      },
      order: [
        ["mois", "ASC"],
        ["jour", "ASC"],
      ],
    });

    const anniversaires = fiches.filter(dansPeriode(periode)).map((a) => enrichir(a));
    if (tri === "prochain") {
      anniversaires.sort((x, y) => x.dansJours - y.dansJours);
    }

    const p = lirePagination(req.query);
    return res.status(200).json({
      nombre: anniversaires.length,
      total: anniversaires.length,
      ...(p && {
        page: p.page,
        pages: Math.max(Math.ceil(anniversaires.length / p.limit), 1),
      }),
      groupes: groupesAnniversaire(),
      anniversaires: p
        ? anniversaires.slice(p.offset, p.offset + p.limit)
        : anniversaires,
    });
  } catch (error) {
    console.error("Erreur récupération anniversaires :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

// Prochains anniversaires pour l'app (membres connectés) : sans l'année de naissance.
export const getAnniversairesAVenir = async (req, res, next) => {
  try {
    const now = new Date(Date.now() + 2 * 60 * 60 * 1000); // UTC+2
    const debutJour = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const anniversaires = await Anniversaire.findAll({
      where: { actif: true },
      attributes: ["nom", "jour", "mois"],
    });
    const aVenir = anniversaires
      .map((a) => {
        let cible = new Date(Date.UTC(now.getUTCFullYear(), a.mois - 1, a.jour));
        if (cible < debutJour) {
          cible = new Date(Date.UTC(now.getUTCFullYear() + 1, a.mois - 1, a.jour));
        }
        const dansJours = Math.round((cible - debutJour) / (1000 * 60 * 60 * 24));
        return { nom: a.nom, jour: a.jour, mois: a.mois, dansJours };
      })
      .sort((x, y) => x.dansJours - y.dansJours)
      .slice(0, 30);
    return res.status(200).json({ nombre: aVenir.length, anniversaires: aVenir });
  } catch (error) {
    console.error("Erreur anniversaires à venir :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

const JOURS_MAX = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Contrôle et nettoie les champs reçus ; renvoie un message si invalide. */
const lireFiche = (corps, actuelle = {}) => {
  const v = (champ) => (corps[champ] !== undefined ? corps[champ] : actuelle[champ]);
  const texte = (champ, max) => {
    const t = v(champ);
    return typeof t === "string" ? t.trim().slice(0, max) || null : null;
  };
  const booleen = (champ, defaut) => {
    const b = v(champ);
    return b === undefined ? defaut : b === true || b === "true";
  };

  const fiche = {
    nom: texte("nom", 150),
    jour: Number(v("jour")),
    mois: Number(v("mois")),
    annee: v("annee") ? Number(v("annee")) : null,
    email: texte("email", 150),
    note: texte("note", 255),
    groupe: v("groupe") || groupesAnniversaire()[0]?.cle || "burning_heart",
    type: v("type") || "naissance",
    typeAutre: texte("typeAutre", 100),
    afficherPublic: booleen("afficherPublic", true),
    actif: booleen("actif", true),
    delaiRappelJours: Math.max(Number(v("delaiRappelJours") ?? 3) || 0, 0),
  };

  if (!fiche.nom) return { erreur: "Le nom est requis." };
  if (!(fiche.mois >= 1 && fiche.mois <= 12)) return { erreur: "Le mois est invalide." };
  if (!(fiche.jour >= 1 && fiche.jour <= JOURS_MAX[fiche.mois - 1])) {
    return { erreur: "Ce jour n'existe pas dans le mois choisi." };
  }
  if (!TYPES_ANNIVERSAIRE.includes(fiche.type)) {
    return { erreur: "Le type d'anniversaire est invalide." };
  }
  if (fiche.type === "autre" && !fiche.typeAutre) {
    return { erreur: "Précisez de quel anniversaire il s'agit." };
  }
  if (fiche.type !== "autre") fiche.typeAutre = null;
  if (!groupesAnniversaire().some((g) => g.cle === fiche.groupe)) {
    return { erreur: "Le groupe choisi n'existe pas." };
  }
  if (fiche.email && !valideEmail(fiche.email)) {
    return { erreur: "Adresse email invalide." };
  }
  return { fiche };
};

export const createAnniversaire = async (req, res, next) => {
  try {
    const { fiche, erreur } = lireFiche(req.body);
    if (erreur) return res.status(400).json({ message: erreur });

    const anniversaire = await Anniversaire.create(fiche);
    await synchroniserIntention(anniversaire);
    return res.status(201).json({
      message: "Anniversaire ajouté et intention de prière planifiée",
      data: enrichir(anniversaire),
    });
  } catch (error) {
    console.error("Erreur création anniversaire :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateAnniversaire = async (req, res, next) => {
  try {
    const anniversaire = await Anniversaire.findByPk(req.params.id);
    if (!anniversaire)
      return res.status(404).json({ message: "Anniversaire introuvable." });

    const { fiche, erreur } = lireFiche(req.body, anniversaire);
    if (erreur) return res.status(400).json({ message: erreur });

    await anniversaire.update(fiche);
    await synchroniserIntention(anniversaire);
    return res.status(200).json({
      message: "Anniversaire mis à jour",
      data: enrichir(anniversaire),
    });
  } catch (error) {
    console.error("Erreur maj anniversaire :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteAnniversaire = async (req, res, next) => {
  try {
    const anniversaire = await Anniversaire.findByPk(req.params.id);
    if (!anniversaire)
      return res.status(404).json({ message: "Anniversaire introuvable." });
    await supprimerIntentionsFutures(anniversaire.idAnniversaire);
    await anniversaire.destroy();
    return res.status(200).json({ message: "Anniversaire supprimé" });
  } catch (error) {
    console.error("Erreur suppression anniversaire :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

/* --------------------------- Vérification (cron) --------------------------- */

const sendMailSafe = async ({ bcc, subject, html }) => {
  if (!bcc || bcc.length === 0) return;
  try {
    await transporter.sendMail({
      from: `"BurningHeart IHS" <${EMAIL}>`,
      to: EMAIL,
      bcc,
      subject,
      html,
    });
  } catch (e) {
    console.error("Erreur email anniversaire :", e.message);
  }
};

const titreAlerte = (a) =>
  ({
    naissance: `Joyeux anniversaire ${a.nom} !`,
    mariage: `Joyeux anniversaire de mariage, ${a.nom} !`,
    ordination: `Joyeux anniversaire d'ordination, ${a.nom} !`,
  })[a.type] || `${a.typeAutre || "Anniversaire"} : ${a.nom}`;

// Vérifie les anniversaires du jour (alerte à tous les abonnés) et à venir
// (rappel en amont aux admins). Exécutée quotidiennement par le planificateur.
export const verifierAnniversaires = async () => {
  const now = new Date(Date.now() + 2 * 60 * 60 * 1000); // UTC+2
  const jour = now.getUTCDate();
  const mois = now.getUTCMonth() + 1;

  const anniversaires = await Anniversaire.findAll({ where: { actif: true } });

  // Nouvelle année ou fiche ancienne : planifie l'intention manquante.
  await completerIntentions();

  // Alerte du jour J → tous les abonnés actifs. Une fiche masquée au public
  // ne donne lieu à aucun envoi général.
  const dujour = anniversaires.filter(
    (a) => a.jour === jour && a.mois === mois && a.afficherPublic,
  );
  if (dujour.length) {
    const abonnes = await Abonne.findAll({
      where: { statut: "actif" },
      attributes: ["email"],
    });
    const bcc = abonnes.map((a) => a.email).filter(Boolean);
    for (const a of dujour) {
      await sendMailSafe({
        bcc,
        subject: titreAlerte(a),
        html:
          birthdayAlertTemplate(a.nom, titreAlerte(a), a.type) +
          mentionDesinscription(),
      });
      // Push (additif) : alerte du jour à toute la communauté.
      await notifierTous({
        titre: titreAlerte(a),
        corps: "Portons cette personne dans notre prière aujourd'hui.",
        categorie: "anniversaire",
        donnees: { type: "anniversaire", id: a.idAnniversaire },
      });
    }
  }

  // Rappel en amont → admins / éditeurs.
  const admins = await Utilisateur.findAll({
    where: { role: { [Op.in]: ["admin", "editeur"] } },
    attributes: ["email"],
  });
  const adminBcc = admins.map((u) => u.email).filter(Boolean);
  let rappels = 0;
  for (const a of anniversaires) {
    const target = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + (a.delaiRappelJours || 0),
      ),
    );
    if (target.getUTCDate() === a.jour && target.getUTCMonth() + 1 === a.mois) {
      const dateStr = `${String(a.jour).padStart(2, "0")}/${String(
        a.mois,
      ).padStart(2, "0")}`;
      await sendMailSafe({
        bcc: adminBcc,
        subject: `Rappel : anniversaire de ${a.nom}`,
        html: birthdayReminderTemplate(a.nom, dateStr, a.delaiRappelJours),
      });
      // Push (additif) : rappel en amont aux admins / éditeurs.
      await notifierParRole(["admin", "editeur"], {
        titre: `Rappel : anniversaire de ${a.nom}`,
        corps: `Le ${dateStr} · pensez à préparer un message.`,
        categorie: "anniversaire",
        donnees: { type: "anniversaire", id: a.idAnniversaire },
      });
      rappels += 1;
    }
  }

  return { jour, mois, dujour: dujour.length, rappels };
};

// Déclenchement manuel (admin) : utile pour tester.
export const declencherVerification = async (req, res, next) => {
  try {
    const resume = await verifierAnniversaires();
    return res
      .status(200)
      .json({ message: "Vérification exécutée", resume });
  } catch (error) {
    console.error("Erreur déclenchement vérification :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
