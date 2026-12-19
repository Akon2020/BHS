import { parametres } from "../services/parametres.service.js";
import crypto from "crypto";
import { Op } from "sequelize";
import { ajouterJours, aujourdhui } from "../utils/dates.js";
import {
  filtreTexte,
  filtreValeur,
  listerAvecPagination,
} from "../utils/liste.js";
import {
  CreneauRdv,
  RendezVous,
  ParametreAgenda,
} from "../models/index.model.js";
import transporter from "../config/nodemailer.js";
import { EMAIL } from "../config/env.js";
import { valideEmail } from "../middlewares/email.middleware.js";
import {
  rdvConfirmationTemplate,
  rdvStatutTemplate,
} from "../utils/agenda-email.template.js";
import { notifierParEmail } from "../utils/notification.service.js";

const STATUT_RDV_LABEL = {
  approuve: "Votre rendez-vous est approuvé",
  refuse: "Votre demande de rendez-vous a été refusée",
  reprogramme: "Votre rendez-vous a été reprogrammé",
};

const OCCUPE = ["en_attente", "approuve", "reprogramme"];
const STATUTS_RDV = [
  "en_attente",
  "approuve",
  "refuse",
  "reprogramme",
  "termine",
  "annule",
];
const todayISO = () => aujourdhui();

// L'application mobile installée ne connaît que les quatre premiers statuts :
// sans `complet=1`, les nouveaux sont ramenés à leur équivalent.
const EQUIVALENTS = { termine: "approuve", annule: "refuse" };
const adapterStatuts = (liste, complet) =>
  complet === "1"
    ? liste
    : liste.map((r) => {
        const rdv = r.toJSON();
        rdv.statut = EQUIVALENTS[rdv.statut] || rdv.statut;
        return rdv;
      });

const getParametre = async () => {
  const [param] = await ParametreAgenda.findOrCreate({
    where: { idParametre: 1 },
    defaults: { idParametre: 1 },
  });
  return param;
};

/* ----------------------------- Paramètres ----------------------------- */

export const getParametreAgenda = async (req, res, next) => {
  try {
    const param = await getParametre();
    return res.status(200).json({ parametre: param });
  } catch (error) {
    console.error("Erreur paramètre agenda :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateParametreAgenda = async (req, res, next) => {
  try {
    const param = await getParametre();
    const { coordinateurNom, coordinateurFonction, message, actif } = req.body;
    if (coordinateurNom !== undefined) param.coordinateurNom = coordinateurNom;
    if (coordinateurFonction !== undefined)
      param.coordinateurFonction = coordinateurFonction;
    if (message !== undefined) param.message = message;
    if (actif !== undefined) param.actif = actif;
    await param.save();
    return res.status(200).json({ message: "Paramètres mis à jour", data: param });
  } catch (error) {
    console.error("Erreur maj paramètre agenda :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

/* ------------------------------ Créneaux ------------------------------ */

const JOUR_MAX_SERIE = 184; // environ six mois
const enMinutes = (h) => {
  const [a, b] = String(h || "").split(":").map(Number);
  return Number.isFinite(a) && Number.isFinite(b) ? a * 60 + b : NaN;
};
const enHeure = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00`;

/**
 * Génère des créneaux sur une période, par exemple chaque mardi et jeudi de
 * 15h à 17h, toutes les 30 minutes. Les créneaux déjà présents sont ignorés.
 */
export const genererCreneaux = async (req, res) => {
  const { du, au, jours, heureDebut, heureFin, duree, pause, capacite, lieu } =
    req.body || {};
  const debut = enMinutes(heureDebut);
  const fin = enMinutes(heureFin);
  const minutes = Number(duree) || 30;
  const repos = Math.max(Number(pause) || 0, 0);
  const choisis = [].concat(jours ?? []).map(Number).filter((j) => j >= 0 && j <= 6);
  const iso = /^\d{4}-\d{2}-\d{2}$/;

  if (!iso.test(du || "") || !iso.test(au || "") || au < du || au < todayISO()) {
    return res.status(400).json({ message: "La période choisie est invalide." });
  }
  if (!choisis.length) {
    return res.status(400).json({ message: "Choisissez au moins un jour." });
  }
  if (!(fin > debut) || minutes < 5 || debut + minutes > fin) {
    return res.status(400).json({ message: "Les horaires choisis sont invalides." });
  }
  if (ajouterJours(du, JOUR_MAX_SERIE) < au) {
    return res.status(400).json({ message: "La période ne peut pas dépasser six mois." });
  }

  const existants = new Set(
    (
      await CreneauRdv.findAll({
        where: { date: { [Op.between]: [du, au] } },
        attributes: ["date", "heureDebut"],
      })
    ).map((c) => `${c.date} ${String(c.heureDebut).slice(0, 5)}`),
  );
  const serie = crypto.randomUUID();
  const nouveaux = [];
  for (let date = du < todayISO() ? todayISO() : du; date <= au; date = ajouterJours(date, 1)) {
    if (!choisis.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) continue;
    for (let m = debut; m + minutes <= fin; m += minutes + repos) {
      if (existants.has(`${date} ${enHeure(m).slice(0, 5)}`)) continue;
      nouveaux.push({
        date,
        heureDebut: enHeure(m),
        heureFin: enHeure(m + minutes),
        capacite: Math.max(Number(capacite) || 1, 1),
        lieu: String(lieu || "").trim().slice(0, 150) || null,
        serie,
      });
    }
  }
  if (!nouveaux.length) {
    return res.status(409).json({ message: "Tous ces créneaux existent déjà." });
  }
  if (nouveaux.length > 500) {
    return res.status(400).json({
      message: `Cette série créerait ${nouveaux.length} créneaux (500 maximum). Réduisez la période.`,
    });
  }
  await CreneauRdv.bulkCreate(nouveaux);
  req.cibleJournal = `${nouveaux.length} créneaux`;
  return res.status(201).json({
    message: `${nouveaux.length} créneau${nouveaux.length > 1 ? "x créés" : " créé"}`,
    nombre: nouveaux.length,
  });
};

/** Supprime plusieurs créneaux libres ; ceux déjà réservés sont conservés. */
export const supprimerCreneaux = async (req, res) => {
  const ids = [].concat(req.body?.ids ?? []).map(Number).filter((n) => n > 0);
  const creneaux = await CreneauRdv.findAll({
    where: { idCreneau: ids },
    include: [{ model: RendezVous, as: "rendezVous", attributes: ["statut"] }],
  });
  const libres = creneaux.filter(
    (c) => !(c.rendezVous || []).some((r) => OCCUPE.includes(r.statut)),
  );
  await CreneauRdv.destroy({ where: { idCreneau: libres.map((c) => c.idCreneau) } });
  const gardes = creneaux.length - libres.length;
  req.cibleJournal = `${libres.length} créneaux`;
  return res.status(200).json({
    message: gardes
      ? `${libres.length} supprimé(s), ${gardes} conservé(s) car réservé(s)`
      : `${libres.length} créneau(x) supprimé(s)`,
  });
};

const withReste = (creneau) => {
  const occupes = (creneau.rendezVous || []).filter((r) =>
    OCCUPE.includes(r.statut),
  ).length;
  const c = creneau.toJSON();
  c.reste = Math.max((creneau.capacite || 0) - occupes, 0);
  return c;
};

export const getCreneaux = async (req, res, next) => {
  try {
    const { du, au } = req.query;
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    const creneaux = await CreneauRdv.findAll({
      where:
        iso.test(du || "") && iso.test(au || "")
          ? { date: { [Op.between]: [du, au] } }
          : {},
      include: [
        {
          model: RendezVous,
          as: "rendezVous",
          attributes: ["idRendezVous", "nom", "statut", "heureDebut"],
        },
      ],
      order: [
        ["date", "ASC"],
        ["heureDebut", "ASC"],
      ],
    });
    return res
      .status(200)
      .json({ nombre: creneaux.length, creneaux: creneaux.map(withReste) });
  } catch (error) {
    console.error("Erreur récupération créneaux :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getCreneauxDisponibles = async (req, res, next) => {
  try {
    const creneaux = await CreneauRdv.findAll({
      where: { actif: true, date: { [Op.gte]: todayISO() } },
      include: [{ model: RendezVous, as: "rendezVous", attributes: ["statut"] }],
      order: [
        ["date", "ASC"],
        ["heureDebut", "ASC"],
      ],
    });
    const dispo = creneaux.map(withReste).filter((c) => c.reste > 0);
    return res.status(200).json({ nombre: dispo.length, creneaux: dispo });
  } catch (error) {
    console.error("Erreur créneaux disponibles :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const createCreneau = async (req, res, next) => {
  try {
    const { date, heureDebut, heureFin, capacite, lieu } = req.body;
    if (!date || !heureDebut || !heureFin) {
      return res
        .status(400)
        .json({ message: "Date, heure de début et de fin sont requises." });
    }
    if (!(enMinutes(heureFin) > enMinutes(heureDebut))) {
      return res
        .status(400)
        .json({ message: "L'heure de fin doit suivre l'heure de début." });
    }
    const creneau = await CreneauRdv.create({
      lieu: String(lieu || "").trim().slice(0, 150) || null,
      date,
      heureDebut,
      heureFin,
      capacite: Number(capacite) || 1,
    });
    return res
      .status(201)
      .json({ message: "Créneau créé", data: creneau });
  } catch (error) {
    console.error("Erreur création créneau :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateCreneau = async (req, res, next) => {
  try {
    const creneau = await CreneauRdv.findByPk(req.params.id);
    if (!creneau)
      return res.status(404).json({ message: "Créneau introuvable." });
    const { date, heureDebut, heureFin, capacite, actif, lieu } = req.body;
    if (lieu !== undefined) {
      creneau.lieu = String(lieu || "").trim().slice(0, 150) || null;
    }
    if (date !== undefined) creneau.date = date;
    if (heureDebut !== undefined) creneau.heureDebut = heureDebut;
    if (heureFin !== undefined) creneau.heureFin = heureFin;
    if (capacite !== undefined) creneau.capacite = Number(capacite) || 1;
    if (actif !== undefined) creneau.actif = actif;
    await creneau.save();
    return res.status(200).json({ message: "Créneau mis à jour", data: creneau });
  } catch (error) {
    console.error("Erreur maj créneau :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteCreneau = async (req, res, next) => {
  try {
    const creneau = await CreneauRdv.findByPk(req.params.id);
    if (!creneau)
      return res.status(404).json({ message: "Créneau introuvable." });
    await creneau.destroy();
    return res.status(200).json({ message: "Créneau supprimé" });
  } catch (error) {
    console.error("Erreur suppression créneau :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

/* ----------------------------- Rendez-vous ---------------------------- */

const envoyerEmailRdv = async (html, to, subject) => {
  try {
    await transporter.sendMail({
      from: `"BurningHeart IHS" <${EMAIL}>`,
      to,
      subject,
      html,
    });
  } catch (e) {
    console.error("Erreur email RDV :", e.message);
  }
};

export const reserverRdv = async (req, res, next) => {
  try {
    const { idCreneau, nom, email, telephone, motif } = req.body;
    if (!idCreneau || !nom || !email || !telephone) {
      return res.status(400).json({
        message: "Créneau, nom, email et téléphone sont requis.",
      });
    }
    if (!valideEmail(email)) {
      return res.status(400).json({ message: "Adresse email invalide." });
    }

    const creneau = await CreneauRdv.findByPk(idCreneau, {
      include: [{ model: RendezVous, as: "rendezVous", attributes: ["statut"] }],
    });
    if (!creneau || !creneau.actif) {
      return res.status(404).json({ message: "Créneau indisponible." });
    }
    if (creneau.date < todayISO()) {
      return res.status(400).json({ message: "Ce créneau est passé." });
    }
    const occupes = (creneau.rendezVous || []).filter((r) =>
      OCCUPE.includes(r.statut),
    ).length;
    if (occupes >= creneau.capacite) {
      return res.status(409).json({ message: "Ce créneau est complet." });
    }

    const rdv = await RendezVous.create({
      idCreneau: creneau.idCreneau,
      nom,
      email,
      telephone,
      motif: motif || null,
      date: creneau.date,
      heureDebut: creneau.heureDebut,
      heureFin: creneau.heureFin,
      statut: "en_attente",
    });

    const param = await getParametre();
    res.status(201).json({
      message: "Votre demande de rendez-vous a été enregistrée.",
      data: rdv,
    });

    envoyerEmailRdv(
      rdvConfirmationTemplate(
        nom,
        new Date(creneau.date).toLocaleDateString("fr-FR"),
        String(creneau.heureDebut).slice(0, 5),
        param.coordinateurNom,
      ),
      email,
      `Demande de rendez-vous reçue : ${parametres("identite").nom}`,
    );
  } catch (error) {
    console.error("Erreur réservation RDV :", error);
    if (!res.headersSent) res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const getRendezVous = async (req, res, next) => {
  try {
    const { statut, q, quand } = req.query;
    const jour = todayISO();
    const bornes = {
      aujourdhui: { date: jour },
      avenir: { date: { [Op.gte]: jour } },
      passes: { date: { [Op.lt]: jour } },
    };
    const sens = quand === "avenir" || quand === "aujourdhui" ? "ASC" : "DESC";
    const { lignes: rendezVous, meta } = await listerAvecPagination(
      RendezVous,
      req.query,
      {
        where: {
          ...filtreValeur("statut", statut, STATUTS_RDV),
          ...(bornes[quand] || {}),
          ...filtreTexte(q, ["nom", "email", "telephone", "motif"]),
        },
        include: [{ model: CreneauRdv, as: "creneau" }],
        order: [
          ["date", sens],
          ["heureDebut", sens],
        ],
      },
    );
    return res.status(200).json({
      nombre: meta.total,
      ...meta,
      rendezVous: adapterStatuts(rendezVous, req.query.complet),
    });
  } catch (error) {
    console.error("Erreur récupération RDV :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const suiviRdv = async (req, res, next) => {
  try {
    const email = (req.query.email || "").toString().trim();
    if (!email) return res.status(200).json({ nombre: 0, rendezVous: [] });
    const rendezVous = await RendezVous.findAll({
      where: { email },
      attributes: [
        "idRendezVous",
        "date",
        "heureDebut",
        "heureFin",
        "statut",
        "motif",
        "note",
      ],
      order: [["date", "DESC"]],
    });
    return res.status(200).json({
      nombre: rendezVous.length,
      rendezVous: adapterStatuts(rendezVous, req.query.complet),
    });
  } catch (error) {
    console.error("Erreur suivi RDV :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const updateStatutRdv = async (req, res, next) => {
  try {
    const { statut, note, date, heureDebut, heureFin } = req.body;
    if (statut && !STATUTS_RDV.includes(statut)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const rdv = await RendezVous.findByPk(req.params.id);
    if (!rdv) return res.status(404).json({ message: "Rendez-vous introuvable." });

    if (statut) rdv.statut = statut;
    if (note !== undefined) rdv.note = note;
    // Reprogrammation : nouvelle date/heure.
    if (date) rdv.date = date;
    if (heureDebut) rdv.heureDebut = heureDebut;
    if (heureFin !== undefined) rdv.heureFin = heureFin;
    await rdv.save();

    const param = await getParametre();
    res.status(200).json({ message: "Rendez-vous mis à jour", data: rdv });

    if (statut && ["approuve", "refuse", "reprogramme"].includes(statut)) {
      envoyerEmailRdv(
        rdvStatutTemplate(
          rdv.nom,
          statut,
          new Date(rdv.date).toLocaleDateString("fr-FR"),
          String(rdv.heureDebut).slice(0, 5),
          rdv.note,
          param.coordinateurNom,
        ),
        rdv.email,
        `Votre rendez-vous : ${parametres("identite").nom}`,
      );

      // Push (additif) : au demandeur s'il possède un compte.
      notifierParEmail(rdv.email, {
        titre: STATUT_RDV_LABEL[statut] ?? "Mise à jour de votre rendez-vous",
        corps: `${new Date(rdv.date).toLocaleDateString("fr-FR")} à ${String(
          rdv.heureDebut,
        ).slice(0, 5)}`,
        categorie: "rendezvous",
        donnees: { type: "rendezvous", id: rdv.idRendezVous },
      }).catch(() => {});
    }
  } catch (error) {
    console.error("Erreur maj statut RDV :", error);
    if (!res.headersSent) res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};

export const deleteRdv = async (req, res, next) => {
  try {
    const rdv = await RendezVous.findByPk(req.params.id);
    if (!rdv) return res.status(404).json({ message: "Rendez-vous introuvable." });
    await rdv.destroy();
    return res.status(200).json({ message: "Rendez-vous supprimé" });
  } catch (error) {
    console.error("Erreur suppression RDV :", error);
    res.status(500).json({ message: "Erreur serveur" });
    next(error);
  }
};
