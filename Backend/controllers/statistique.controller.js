import { Op } from "sequelize";
import db from "../database/db.js";
import {
  Abonne,
  Anniversaire,
  Bannissement,
  Blog,
  Categorie,
  Commentaire,
  Contact,
  CreneauRdv,
  DemandePriere,
  Don,
  Dossier,
  Equipe,
  Evenement,
  FicheIdentite,
  Fichier,
  Galerie,
  InscriptionEvenement,
  JournalActivite,
  MessageEnvoye,
  Newsletter,
  PhotoGalerie,
  Pointage,
  ProfilPointage,
  RendezVous,
  Tache,
  Temoignage,
  TentativeConnexion,
  Utilisateur,
} from "../models/index.model.js";
import {
  dansPeriode,
  groupesAnniversaire,
} from "../services/anniversaire.service.js";
import {
  ajouterJours,
  aujourdhui,
  bornesSemaine,
  debutJour,
} from "../utils/dates.js";

const EQUIPE = ["admin", "editeur"];
const ADMIN = ["admin"];
const TOUS = ["admin", "editeur", "membre"];

/** Une carte : `ton` colore l'icône, `detail` précise la période. */
const carte = (label, valeur, icone, ton, detail) => ({
  label,
  valeur,
  icone,
  ton,
  detail,
});

const n = (Modele, where) => Modele.count({ where });
const depuis = (jours) => ({
  [Op.gte]: new Date(Date.now() - jours * 86400000),
});
const confirme = { [Op.in]: ["approuve", "reprogramme"] };

// Chaque section : rôles autorisés, puis calcul de ses quatre cartes.
const SECTIONS = {
  utilisateurs: [ADMIN, async () => [
    carte("Comptes", await n(Utilisateur), "users"),
    carte("Actifs", await n(Utilisateur, { derniereConnexion: depuis(30) }), "activite", "succes", "connectés depuis 30 jours"),
    carte("Administrateurs", await n(Utilisateur, { role: "admin" }), "bouclier", "primaire"),
    carte("Éditeurs", await n(Utilisateur, { role: "editeur" }), "stylo", "info"),
  ]],
  blog: [EQUIPE, async () => [
    carte("Articles", await n(Blog), "document"),
    carte("Publiés", await n(Blog, { statut: "publie" }), "valide", "succes"),
    carte("Brouillons", await n(Blog, { statut: "brouillon" }), "stylo", "attention"),
    carte("Nouveaux", await n(Blog, { createdAt: depuis(30) }), "tendance", "info", "sur 30 jours"),
  ]],
  categories: [EQUIPE, async () => [
    carte("Catégories", await n(Categorie), "etiquette"),
    carte("Utilisées", await Blog.count({ distinct: true, col: "idCategorie" }), "valide", "succes", "par au moins un article"),
    carte("Articles classés", await n(Blog, { idCategorie: { [Op.ne]: null } }), "document", "info"),
    carte("Fichiers classés", await n(Fichier, { idCategorie: { [Op.ne]: null }, supprimeLe: null }), "dossier", "attention"),
  ]],
  commentaires: [EQUIPE, async () => [
    carte("Commentaires", await n(Commentaire), "message"),
    carte("À modérer", await n(Commentaire, { statut: "attente" }), "horloge", "attention"),
    carte("Approuvés", await n(Commentaire, { statut: "approuve" }), "valide", "succes"),
    carte("Refusés", await n(Commentaire, { statut: { [Op.in]: ["rejete", "spam"] } }), "refuse", "danger"),
  ]],
  temoignages: [EQUIPE, async () => [
    carte("Témoignages", await n(Temoignage), "citation"),
    carte("À relire", await n(Temoignage, { statut: "en_attente" }), "horloge", "attention"),
    carte("Publiés", await n(Temoignage, { statut: "publie" }), "valide", "succes"),
    carte("Déposés par le public", await n(Temoignage, { source: "public" }), "users", "info"),
  ]],
  evenements: [EQUIPE, async () => [
    carte("Événements", await n(Evenement), "calendrier"),
    carte("À venir", await n(Evenement, { statut: "publie", dateEvenement: { [Op.gte]: aujourdhui() } }), "horloge", "succes"),
    carte("Brouillons", await n(Evenement, { statut: "brouillon" }), "stylo", "attention"),
    carte("Inscriptions", await n(InscriptionEvenement, { statut: { [Op.ne]: "annule" } }), "users", "info", "tous événements"),
  ]],
  prieres: [EQUIPE, async () => {
    const jour = aujourdhui();
    return [
      carte("À traiter", await n(DemandePriere, { statut: "nouvelle" }), "horloge", "attention"),
      carte("Portées aujourd'hui", await n(DemandePriere, { statut: "validee", datePriere: jour }), "flamme", "primaire"),
      carte("Planifiées", await n(DemandePriere, { statut: "validee", datePriere: { [Op.gt]: jour } }), "calendrier", "info"),
      carte("Issues d'anniversaires", await n(DemandePriere, { idAnniversaire: { [Op.ne]: null }, datePriere: { [Op.gte]: jour } }), "gateau", "succes"),
    ];
  }],
  galerie: [EQUIPE, async () => [
    carte("Albums", await n(Galerie), "image"),
    carte("Publiés", await n(Galerie, { statut: "publie" }), "valide", "succes"),
    carte("Photos", await n(PhotoGalerie), "image", "info"),
    carte("Liés à un événement", await n(Galerie, { idEvenement: { [Op.ne]: null } }), "calendrier", "attention"),
  ]],
  fichiers: [EQUIPE, async () => {
    const actifs = { supprimeLe: null };
    return [
      carte("Fichiers", await n(Fichier, actifs), "document"),
      carte("Dossiers", await n(Dossier, actifs), "dossier", "attention"),
      carte("Visibles sur le site", await n(Fichier, { ...actifs, statut: { [Op.in]: ["publie", "programme"] } }), "valide", "succes"),
      {
        ...carte("Espace utilisé", Number((await Fichier.sum("tailleTotale")) || 0), "disque", "info"),
        format: "octets",
      },
    ];
  }],
  identites: [EQUIPE, async () => [
    carte("Fiches", await n(FicheIdentite), "carte"),
    carte("Nouvelles", await n(FicheIdentite, { lu: false }), "horloge", "attention"),
    carte("En cours", await n(FicheIdentite, { lu: true, approuve: false }), "activite", "info"),
    carte("Approuvées", await n(FicheIdentite, { approuve: true }), "valide", "succes"),
  ]],
  equipe: [TOUS, async () => [
    carte("Membres", await n(Equipe), "users"),
    carte("Actifs", await n(Equipe, { actif: true }), "valide", "succes"),
    carte("Fonctions", await Equipe.count({ distinct: true, col: "fonction" }), "etiquette", "info"),
    carte("Sans photo", await n(Equipe, { photoProfil: null }), "image", "attention"),
  ]],
  messages: [EQUIPE, async () => [
    carte("Messages reçus", await n(Contact), "courrier"),
    carte("Nouveaux", await n(Contact, { statut: "nouveau" }), "horloge", "attention"),
    carte("Sans réponse", await n(Contact, { repondu: false }), "message", "danger"),
    carte("Envoyés", await n(MessageEnvoye), "envoi", "succes"),
  ]],
  newsletters: [EQUIPE, async () => [
    carte("Newsletters", await n(Newsletter), "courrier"),
    carte("Envoyées", await n(Newsletter, { statut: "envoye" }), "envoi", "succes"),
    carte("Programmées", await n(Newsletter, { statut: "programme" }), "horloge", "attention"),
    carte("Abonnés actifs", await n(Abonne, { statut: "actif" }), "users", "info"),
  ]],
  abonnes: [EQUIPE, async () => [
    carte("Abonnés", await n(Abonne), "users"),
    carte("Actifs", await n(Abonne, { statut: "actif" }), "valide", "succes"),
    carte("Désabonnés", await n(Abonne, { statut: "desabonne" }), "refuse", "danger"),
    carte("Nouveaux", await n(Abonne, { dateAbonnement: depuis(30) }), "tendance", "info", "sur 30 jours"),
  ]],
  dons: [EQUIPE, async () => {
    const sommes = await Don.findAll({
      where: { statut: "confirme", montant: { [Op.ne]: null } },
      attributes: ["devise", [db.fn("SUM", db.col("montant")), "somme"]],
      group: ["devise"],
      raw: true,
    });
    const total = sommes
      .map((s) => `${Number(s.somme).toLocaleString("fr-FR")} ${s.devise}`)
      .join(" + ");
    return [
      carte("Dons déclarés", await n(Don), "don"),
      carte("À confirmer", await n(Don, { statut: "annonce" }), "horloge", "attention"),
      carte("Confirmés", await n(Don, { statut: "confirme" }), "valide", "succes"),
      carte("Montant confirmé", total || "0", "argent", "info"),
    ];
  }],
  agenda: [EQUIPE, async () => {
    const jour = aujourdhui();
    const { fin } = bornesSemaine(jour);
    return [
      carte("En attente", await n(RendezVous, { statut: "en_attente" }), "horloge", "attention"),
      carte("Aujourd'hui", await n(RendezVous, { date: jour, statut: confirme }), "calendrier", "primaire", "confirmés"),
      carte("D'ici dimanche", await n(RendezVous, { date: { [Op.between]: [jour, fin] }, statut: confirme }), "valide", "succes", "confirmés"),
      carte("Créneaux ouverts", await n(CreneauRdv, { actif: true, date: { [Op.gte]: jour } }), "activite", "info"),
    ];
  }],
  anniversaires: [EQUIPE, async () => {
    const fiches = await Anniversaire.findAll({ where: { actif: true } });
    const dans = (periode) => fiches.filter(dansPeriode(periode)).length;
    const groupes = groupesAnniversaire()
      .map((g) => `${fiches.filter((a) => a.groupe === g.cle).length} ${g.libelle}`)
      .join(", ");
    return [
      carte("Personnes fêtées", fiches.length, "gateau", undefined, groupes),
      carte("Aujourd'hui", dans("aujourdhui"), "flamme", "primaire"),
      carte("Cette semaine", dans("semaine"), "calendrier", "succes"),
      carte("Ce mois-ci", dans("mois"), "tendance", "info"),
    ];
  }],
  taches: [TOUS, async () => [
    carte("À faire", await n(Tache, { statut: "a_faire" }), "liste"),
    carte("En cours", await n(Tache, { statut: "en_cours" }), "activite", "info"),
    carte("En retard", await n(Tache, { statut: { [Op.ne]: "fait" }, echeance: { [Op.lt]: aujourdhui() } }), "horloge", "danger"),
    carte("Terminées", await n(Tache, { statut: "fait" }), "valide", "succes"),
  ]],
  pointage: [EQUIPE, async () => {
    const jour = aujourdhui();
    const ceMois = { date: { [Op.gte]: `${jour.slice(0, 7)}-01` } };
    const minutes = await Pointage.sum("dureeMinutes", { where: ceMois });
    return [
      carte("Profils actifs", await n(ProfilPointage, { actif: true }), "users"),
      carte("Pointages du jour", await n(Pointage, { date: jour }), "horloge", "primaire"),
      carte("Ce mois-ci", await n(Pointage, ceMois), "calendrier", "info", "pointages"),
      carte("Heures du mois", `${Math.round((minutes || 0) / 60)} h`, "activite", "succes"),
    ];
  }],
  calendrier: [EQUIPE, async () => {
    const jour = aujourdhui();
    const dans30 = { [Op.between]: [jour, ajouterJours(jour, 30)] };
    const evenements = await n(Evenement, { statut: "publie", dateEvenement: dans30 });
    const rdv = await n(RendezVous, { date: dans30, statut: { [Op.notIn]: ["refuse", "annule"] } });
    const fiches = await Anniversaire.findAll({ where: { actif: true } });
    const anniversaires = fiches.filter(dansPeriode("30jours")).length;
    return [
      carte("30 prochains jours", evenements + rdv + anniversaires, "calendrier"),
      carte("Événements", evenements, "flamme", "primaire"),
      carte("Rendez-vous", rdv, "horloge", "info"),
      carte("Anniversaires", anniversaires, "gateau", "attention"),
    ];
  }],
  securite: [ADMIN, async () => {
    const jour = { [Op.gte]: debutJour(aujourdhui()) };
    return [
      carte("Connexions du jour", await n(TentativeConnexion, { reussie: true, createdAt: jour }), "valide", "succes"),
      carte("Échecs", await n(TentativeConnexion, { reussie: false, createdAt: depuis(7) }), "refuse", "danger", "sur 7 jours"),
      carte("Accès bloqués", await n(Bannissement, { actif: true, [Op.or]: [{ expireLe: null }, { expireLe: { [Op.gt]: new Date() } }] }), "bouclier", "attention"),
      carte("Actions du jour", await n(JournalActivite, { createdAt: jour }), "activite", "info"),
    ];
  }],
};

export const getStatistiques = async (req, res) => {
  const section = SECTIONS[req.params.section];
  if (!section) return res.status(404).json({ message: "Section inconnue." });
  const [roles, calculer] = section;
  if (!roles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "Accès refusé: permission insuffisant" });
  }
  return res.status(200).json({ cartes: await calculer() });
};
