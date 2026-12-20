import { Op } from "sequelize";
import transporter from "../config/nodemailer.js";
import { EMAIL } from "../config/env.js";
import {
  Abonne,
  Newsletter,
  NewsletterAbonne,
  Utilisateur,
} from "../models/index.model.js";
import {
  entetesDesinscription,
  lienDesinscription,
} from "../utils/desinscription.js";
import { newsletterEmailTemplate } from "../utils/email.template.js";
import { notifierUtilisateurs } from "../utils/notification.service.js";

const MINUTE = 60 * 1000;
// Sans nouvelle d'un envoi depuis ce délai, on le considère interrompu
// (redémarrage du serveur) et il peut être repris.
const INTERROMPU_APRES = 15 * MINUTE;
// Au-delà de ce retard, l'envoi n'a plus lieu tout seul : l'équipe décide.
const RETARD_MAX = 24 * 60 * MINUTE;

// Tant que la newsletter n'est pas envoyée, `dateEnvoi` sert de témoin
// d'activité : vide, aucun envoi n'est lancé ; sinon, dernier signe de vie.

/** Vrai si un envoi est en cours pour cette newsletter. */
export const envoiEnCours = (n) =>
  n.statut !== "envoye" &&
  Boolean(n.dateEnvoi) &&
  Date.now() - new Date(n.dateEnvoi).getTime() < INTERROMPU_APRES;

const prevenir = async (newsletter, titre, corps) => {
  const admins = await Utilisateur.findAll({
    where: { role: "admin" },
    attributes: ["idUtilisateur"],
  });
  await notifierUtilisateurs(
    [newsletter.writedBy, ...admins.map((a) => a.idUtilisateur)],
    {
      titre,
      corps,
      categorie: "newsletter",
      donnees: { type: "newsletter", id: newsletter.idNewsletter },
    },
  );
};

const suivi = (newsletter, idAbonne, valeurs) =>
  NewsletterAbonne.update(valeurs, {
    where: { idNewsletter: newsletter.idNewsletter, idAbonne },
  });

const modifier = (newsletter, valeurs, where = {}) =>
  Newsletter.update(valeurs, {
    where: { idNewsletter: newsletter.idNewsletter, ...where },
  });

/** Marque la newsletter envoyée, ou la rend aux brouillons si rien n'est parti. */
const terminer = async (newsletter) => {
  const compter = (statut) =>
    NewsletterAbonne.count({
      where: { idNewsletter: newsletter.idNewsletter, statut },
    });
  const [envoyes, echecs] = [await compter("envoye"), await compter("echec")];
  const programmee = newsletter.statut === "programme";

  if (!envoyes) {
    await modifier(newsletter, {
      statut: "brouillon",
      dateEnvoi: null,
      dateProgrammee: null,
    });
    await prevenir(
      newsletter,
      "Newsletter non envoyée",
      `« ${newsletter.titreInterne} » n'a pu être envoyée à aucun abonné. Elle est de nouveau dans les brouillons.`,
    );
    return;
  }
  await modifier(newsletter, { statut: "envoye", dateEnvoi: new Date() });
  if (programmee || echecs) {
    await prevenir(
      newsletter,
      "Newsletter envoyée",
      `« ${newsletter.titreInterne} » : ${envoyes} envoi(s) réussi(s), ${echecs} échec(s).`,
    );
  }
};

/** Envoie les emails un par un, en tenant à jour le suivi de chaque abonné. */
const envoyerATous = async (newsletter, abonnes) => {
  for (const abonne of abonnes) {
    try {
      await transporter.sendMail({
        from: `"BurningHeart IHS" <${EMAIL}>`,
        to: abonne.email,
        subject: newsletter.objetMail,
        html: newsletterEmailTemplate(
          abonne.nomComplet,
          newsletter.objetMail,
          newsletter.contenu,
          lienDesinscription(abonne.idAbonne),
        ),
        headers: entetesDesinscription(abonne.idAbonne),
      });
      await suivi(newsletter, abonne.idAbonne, {
        statut: "envoye",
        dateEnvoi: new Date(),
      });
    } catch (err) {
      console.error(`Erreur envoi newsletter à ${abonne.email}:`, err.message);
      await suivi(newsletter, abonne.idAbonne, { statut: "echec" });
    }
    await modifier(newsletter, { dateEnvoi: new Date() });
  }
  await terminer(newsletter);
};

/**
 * Prépare le suivi et démarre l'envoi en arrière-plan. Un abonné qui a déjà
 * reçu la newsletter (envoi interrompu) ne la reçoit pas deux fois.
 */
export const demarrerEnvoi = async (newsletter) => {
  if (newsletter.statut === "envoye") {
    return { started: false, reason: "deja_envoye" };
  }
  if (envoiEnCours(newsletter)) return { started: false, reason: "en_cours" };

  // Réservation : si plusieurs instances de l'API tournent, une seule obtient
  // la ligne dans l'état attendu et fait l'envoi.
  const [reservee] = await modifier(
    newsletter,
    { dateEnvoi: new Date() },
    { statut: newsletter.statut, dateEnvoi: newsletter.dateEnvoi || null },
  );
  if (!reservee) return { started: false, reason: "en_cours" };

  try {
    const { idNewsletter } = newsletter;
    const dejaServis = await NewsletterAbonne.findAll({
      where: { idNewsletter, statut: "envoye" },
      attributes: ["idAbonne"],
    });
    const abonnes = await Abonne.findAll({
      where: {
        statut: "actif",
        idAbonne: { [Op.notIn]: dejaServis.map((s) => s.idAbonne) },
      },
    });
    if (!abonnes.length && !dejaServis.length) {
      await modifier(newsletter, { dateEnvoi: null });
      return { started: false, reason: "aucun_abonne" };
    }

    await NewsletterAbonne.destroy({
      where: { idNewsletter, statut: { [Op.ne]: "envoye" } },
    });
    await NewsletterAbonne.bulkCreate(
      abonnes.map((a) => ({
        idNewsletter,
        idAbonne: a.idAbonne,
        statut: "attente",
      })),
    );

    // Non attendu : la requête peut répondre immédiatement.
    envoyerATous(newsletter, abonnes).catch((e) =>
      console.error("Erreur envoi newsletter :", e.message),
    );
    return { started: true, total: abonnes.length };
  } catch (e) {
    await modifier(newsletter, { dateEnvoi: null });
    throw e;
  }
};

/** Rend aux brouillons les newsletters dont l'heure est passée depuis longtemps. */
const mettreDeCoteLesRetards = async (maintenant) => {
  const enRetard = await Newsletter.findAll({
    where: {
      statut: "programme",
      dateEnvoi: null,
      dateProgrammee: { [Op.lt]: new Date(maintenant - RETARD_MAX) },
    },
  });
  for (const n of enRetard) {
    const [faite] = await modifier(
      n,
      { statut: "brouillon", dateProgrammee: null },
      { statut: "programme", dateEnvoi: null },
    );
    if (!faite) continue;
    const prevue = n.dateProgrammee.toLocaleString("fr-FR", {
      timeZone: "Africa/Lubumbashi",
      dateStyle: "long",
      timeStyle: "short",
    });
    await prevenir(
      n,
      "Newsletter à reprogrammer",
      `« ${n.titreInterne} » était prévue le ${prevue} et n'est pas partie. Elle est dans les brouillons.`,
    );
  }
};

/** Envoie les newsletters dont l'heure est venue et reprend les envois coupés. */
export const traiterNewslettersProgrammees = async () => {
  const maintenant = Date.now();
  await mettreDeCoteLesRetards(maintenant);

  const aEnvoyer = await Newsletter.findAll({
    where: {
      statut: "programme",
      dateEnvoi: null,
      dateProgrammee: { [Op.lte]: new Date(maintenant) },
    },
  });
  const interrompues = await Newsletter.findAll({
    where: {
      statut: { [Op.ne]: "envoye" },
      dateEnvoi: { [Op.lt]: new Date(maintenant - INTERROMPU_APRES) },
    },
  });
  for (const n of [...aEnvoyer, ...interrompues]) await demarrerEnvoi(n);
};
