import { Op } from "sequelize";
import {
  Abonne,
  Anniversaire,
  Blog,
  Categorie,
  Commentaire,
  Contact,
  DemandePriere,
  Don,
  Evenement,
  FicheIdentite,
  Fichier,
  Galerie,
  InscriptionEvenement,
  JournalActivite,
  Newsletter,
  PhotoGalerie,
  Pointage,
  ProfilPointage,
  RendezVous,
  Tache,
  Temoignage,
  TentativeConnexion,
  Utilisateur,
  Visite,
} from "../models/index.model.js";
import { FUSEAU, prochaineOccurrence } from "../utils/dates.js";
import { filtrePeriode } from "../utils/liste.js";
import { groupesAnniversaire } from "./anniversaire.service.js";

const LIMITE = 10000;
const EQUIPE = ["admin", "editeur"];
const ADMIN = ["admin"];

/* ------------------------------ Mise en forme ----------------------------- */

export const jourFr = (d) =>
  !d
    ? ""
    : /^\d{4}-\d{2}-\d{2}$/.test(d)
      ? d.split("-").reverse().join("/")
      : new Date(d).toLocaleDateString("fr-FR", { timeZone: FUSEAU });
const instantFr = (d) =>
  d
    ? new Date(d).toLocaleString("fr-FR", {
        timeZone: FUSEAU,
        dateStyle: "short",
        timeStyle: "short",
      })
    : "";
const heure = (h) => String(h || "").slice(0, 5);
const ouiNon = (b) => (b ? "Oui" : "Non");
const duree = (m) =>
  m ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : "";
const mega = (o) => `${(Number(o || 0) / 1048576).toFixed(2)} Mo`;
const libelles = (table) => (v) => table[v] || v || "";

const STATUTS = libelles({
  brouillon: "Brouillon",
  publie: "Publié",
  programme: "Programmé",
  archive: "Archivé",
  annule: "Annulé",
  termine: "Terminé",
  confirme: "Confirmé",
  annonce: "Annoncé",
  en_attente: "En attente",
  attente: "En attente",
  approuve: "Approuvé",
  rejete: "Refusé",
  refuse: "Refusé",
  spam: "Indésirable",
  reprogramme: "Reprogrammé",
  nouveau: "Nouveau",
  lu: "Lu",
  traite: "Traité",
  actif: "Actif",
  inactif: "Inactif",
  desabonne: "Désabonné",
  envoye: "Envoyée",
  a_faire: "À faire",
  en_cours: "En cours",
  fait: "Terminée",
  nouvelle: "Nouvelle",
  validee: "Planifiée",
  archivee: "Archivée",
});
const ROLES = libelles({ admin: "Administrateur", editeur: "Éditeur", membre: "Membre" });
const PAIEMENTS = libelles({
  non_paye: "Non payé",
  partiel: "Partiel",
  paye: "Payé",
  accepte_non_paye: "Accepté non payé",
});
const MOYENS = libelles({ carte: "Carte", virement: "Virement", mobile: "Mobile Money" });
const TYPES = libelles({
  naissance: "Naissance",
  mariage: "Mariage",
  ordination: "Ordination",
});

/* ------------------------------- Catalogue -------------------------------- */

/** Rapport simple : un modèle, un champ de date facultatif, des colonnes. */
const rapport = ({ modele, date, dateSeule, options = {}, ...reste }) => ({
  periode: Boolean(date),
  ...reste,
  lignes: ({ debut, fin }) =>
    modele.findAll({
      where: {
        ...options.where,
        ...(date
          ? dateSeule
            ? bornesJour(date, debut, fin)
            : filtrePeriode(date, debut, fin)
          : {}),
      },
      include: options.include,
      attributes: options.attributes,
      order: options.order || [[date || modele.primaryKeyAttribute, "DESC"]],
      limit: LIMITE,
    }),
});

const bornesJour = (champ, debut, fin) => {
  const b = {
    ...(debut && { [Op.gte]: debut }),
    ...(fin && { [Op.lte]: fin }),
  };
  return debut || fin ? { [champ]: b } : {};
};

// Colonnes : [titre, valeur, poids de largeur].
export const RAPPORTS = {
  evenements: rapport({
    titre: "Événements",
    description: "Dates, lieux, statuts et nombre d'inscrits",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Evenement,
    date: "dateEvenement",
    dateSeule: true,
    options: {
      include: [
        { model: InscriptionEvenement, as: "inscriptions", attributes: ["statut"] },
      ],
    },
    colonnes: [
      ["Titre", (e) => e.titre, 3],
      ["Date", (e) => jourFr(e.dateEvenement), 1.2],
      ["Horaire", (e) => `${heure(e.heureDebut)} à ${heure(e.heureFin)}`, 1.4],
      ["Lieu", (e) => e.lieu, 2],
      ["Statut", (e) => STATUTS(e.statut), 1.1],
      ["Places", (e) => e.nombrePlaces, 0.8],
      ["Inscrits", (e) => (e.inscriptions || []).filter((i) => i.statut !== "annule").length, 0.9],
    ],
  }),
  inscriptions: rapport({
    titre: "Inscriptions aux événements",
    description: "Participants, coordonnées et paiements",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: InscriptionEvenement,
    date: "dateInscription",
    options: {
      include: [
        { model: Evenement, as: "evenement", attributes: ["titre", "devise", "estPayant"] },
        { model: Utilisateur, as: "utilisateur", attributes: ["nomComplet", "email"] },
      ],
    },
    colonnes: [
      ["Participant", (i) => i.utilisateur?.nomComplet || i.nomComplet, 2],
      ["Email", (i) => i.utilisateur?.email || i.email, 2.4],
      ["Téléphone", (i) => i.telephone, 1.4],
      ["Événement", (i) => i.evenement?.titre, 2.4],
      ["Statut", (i) => STATUTS(i.statut), 1.1],
      ["Paiement", (i) => (i.evenement?.estPayant ? PAIEMENTS(i.statutPaiement) : "Gratuit"), 1.3],
      ["Payé", (i) => (i.evenement?.estPayant ? `${Number(i.montantPaye)} ${i.evenement.devise}` : ""), 1],
      ["Inscrit le", (i) => jourFr(i.dateInscription), 1.1],
    ],
  }),
  articles: rapport({
    titre: "Articles du blog",
    description: "Articles, auteurs, catégories et statuts",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Blog,
    date: "createdAt",
    options: {
      attributes: { exclude: ["contenu"] },
      include: [
        { model: Utilisateur, as: "auteur", attributes: ["nomComplet"] },
        { model: Categorie, as: "categorie", attributes: ["nomCategorie"] },
      ],
    },
    colonnes: [
      ["Titre", (b) => b.titre, 4],
      ["Auteur", (b) => b.auteur?.nomComplet, 1.8],
      ["Catégorie", (b) => b.categorie?.nomCategorie, 1.5],
      ["Statut", (b) => STATUTS(b.statut), 1],
      ["Créé le", (b) => jourFr(b.createdAt), 1.1],
    ],
  }),
  commentaires: rapport({
    titre: "Commentaires",
    description: "Commentaires du blog et leur modération",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Commentaire,
    date: "dateCommentaire",
    options: { include: [{ model: Blog, as: "blog", attributes: ["titre"] }] },
    colonnes: [
      ["Auteur", (c) => c.nomComplet, 1.5],
      ["Article", (c) => c.blog?.titre, 2],
      ["Commentaire", (c) => c.contenu, 4],
      ["Statut", (c) => STATUTS(c.statut), 1],
      ["Date", (c) => jourFr(c.dateCommentaire), 1],
    ],
  }),
  temoignages: rapport({
    titre: "Témoignages",
    description: "Témoignages publiés et en attente de relecture",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Temoignage,
    date: "createdAt",
    colonnes: [
      ["Auteur", (t) => t.auteur, 1.6],
      ["Fonction", (t) => t.fonction, 1.5],
      ["Témoignage", (t) => t.contenu, 4.5],
      ["Origine", (t) => (t.source === "public" ? "Public" : "Équipe"), 0.9],
      ["Statut", (t) => STATUTS(t.statut), 1],
      ["Date", (t) => jourFr(t.createdAt), 1],
    ],
  }),
  galeries: rapport({
    titre: "Albums photo",
    description: "Albums, activités et nombre de photos",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Galerie,
    date: "dateActivite",
    dateSeule: true,
    options: {
      include: [
        { model: PhotoGalerie, as: "photos", attributes: ["idPhoto"] },
        { model: Evenement, as: "evenement", attributes: ["titre"] },
      ],
    },
    colonnes: [
      ["Album", (g) => g.titre, 3],
      ["Activité du", (g) => jourFr(g.dateActivite), 1.1],
      ["Lieu", (g) => g.lieu, 1.8],
      ["Événement lié", (g) => g.evenement?.titre, 2],
      ["Photos", (g) => (g.photos || []).length, 0.8],
      ["Statut", (g) => STATUTS(g.statut), 1],
    ],
  }),
  fichiers: rapport({
    titre: "Fichiers",
    description: "Documents du gestionnaire de fichiers",
    groupe: "Contenu",
    roles: EQUIPE,
    modele: Fichier,
    date: "createdAt",
    options: {
      where: { supprimeLe: null },
      include: [
        { association: "dossier", attributes: ["nom"] },
        { model: Categorie, as: "categorie", attributes: ["nomCategorie"] },
        { model: Utilisateur, as: "createur", attributes: ["nomComplet"] },
      ],
    },
    colonnes: [
      ["Nom", (f) => f.nomReference, 3],
      ["Dossier", (f) => f.dossier?.nom || "Racine", 1.5],
      ["Catégorie", (f) => f.categorie?.nomCategorie, 1.4],
      ["Taille", (f) => mega(f.tailleTotale), 1],
      ["Statut", (f) => STATUTS(f.statut), 1],
      ["Ajouté par", (f) => f.createur?.nomComplet, 1.5],
      ["Ajouté le", (f) => jourFr(f.createdAt), 1],
    ],
  }),
  dons: rapport({
    titre: "Dons",
    description: "Dons déclarés et confirmés, par moyen de paiement",
    groupe: "Finances",
    roles: EQUIPE,
    modele: Don,
    date: "createdAt",
    colonnes: [
      ["Donateur", (d) => d.nom, 2],
      ["Email", (d) => d.email, 2.4],
      ["Montant", (d) => (d.montant ? Number(d.montant) : ""), 1],
      ["Devise", (d) => d.devise, 0.8],
      ["Moyen", (d) => MOYENS(d.moyen), 1.2],
      ["Statut", (d) => STATUTS(d.statut), 1],
      ["Date", (d) => jourFr(d.createdAt), 1],
    ],
  }),
  finances_evenements: {
    titre: "Finances des événements",
    description: "Montants attendus et encaissés par événement payant",
    groupe: "Finances",
    roles: EQUIPE,
    periode: true,
    lignes: async ({ debut, fin }) => {
      const evenements = await Evenement.findAll({
        where: { estPayant: true, ...bornesJour("dateEvenement", debut, fin) },
        include: [{ model: InscriptionEvenement, as: "inscriptions" }],
        order: [["dateEvenement", "DESC"]],
      });
      return evenements.map((e) => {
        const inscrits = (e.inscriptions || []).filter((i) => i.statut !== "annule");
        const attendu = inscrits.length * Number(e.montant || 0);
        const encaisse = inscrits.reduce((s, i) => s + Number(i.montantPaye || 0), 0);
        return { e, inscrits: inscrits.length, attendu, encaisse };
      });
    },
    colonnes: [
      ["Événement", (l) => l.e.titre, 3],
      ["Date", (l) => jourFr(l.e.dateEvenement), 1.1],
      ["Tarif", (l) => Number(l.e.montant || 0), 0.9],
      ["Inscrits", (l) => l.inscrits, 0.9],
      ["Attendu", (l) => l.attendu, 1],
      ["Encaissé", (l) => l.encaisse, 1],
      ["Reste", (l) => Math.max(l.attendu - l.encaisse, 0), 1],
      ["Devise", (l) => l.e.devise, 0.8],
    ],
  },
  anniversaires: {
    titre: "Anniversaires",
    description: "Personnes fêtées, par groupe et par type",
    groupe: "Communauté",
    roles: EQUIPE,
    periode: false,
    lignes: async () => {
      const fiches = await Anniversaire.findAll({
        order: [
          ["mois", "ASC"],
          ["jour", "ASC"],
        ],
      });
      const noms = new Map(groupesAnniversaire().map((g) => [g.cle, g.libelle]));
      return fiches.map((a) => ({ a, groupe: noms.get(a.groupe) || a.groupe }));
    },
    colonnes: [
      ["Nom", ({ a }) => a.nom, 2.4],
      ["Groupe", ({ groupe }) => groupe, 1.4],
      ["Type", ({ a }) => a.typeAutre || TYPES(a.type), 1.4],
      ["Jour", ({ a }) => `${String(a.jour).padStart(2, "0")}/${String(a.mois).padStart(2, "0")}`, 0.8],
      ["Année", ({ a }) => a.annee || "", 0.8],
      ["Prochaine date", ({ a }) => jourFr(prochaineOccurrence(a.mois, a.jour)), 1.2],
      ["Email", ({ a }) => a.email, 2.2],
      ["Actif", ({ a }) => ouiNon(a.actif), 0.7],
    ],
  },
  prieres: rapport({
    titre: "Table de prière",
    description: "Intentions reçues et planifiées",
    groupe: "Communauté",
    roles: EQUIPE,
    modele: DemandePriere,
    date: "createdAt",
    colonnes: [
      ["Prénom", (d) => d.prenom || (d.source === "equipe" ? "Équipe" : "Anonyme"), 1.3],
      ["Intention", (d) => d.intention, 5],
      ["Partage", (d) => ouiNon(d.partagePublic), 0.8],
      ["Statut", (d) => STATUTS(d.statut), 1],
      ["Jour de prière", (d) => jourFr(d.datePriere), 1.2],
      ["Reçue le", (d) => jourFr(d.createdAt), 1],
    ],
  }),
  rendezvous: rapport({
    titre: "Rendez-vous",
    description: "Demandes, dates et suivi des rencontres",
    groupe: "Communauté",
    roles: EQUIPE,
    modele: RendezVous,
    date: "date",
    dateSeule: true,
    colonnes: [
      ["Nom", (r) => r.nom, 2],
      ["Téléphone", (r) => r.telephone, 1.4],
      ["Email", (r) => r.email, 2.2],
      ["Date", (r) => jourFr(r.date), 1],
      ["Heure", (r) => heure(r.heureDebut), 0.8],
      ["Motif", (r) => r.motif, 2.5],
      ["Statut", (r) => STATUTS(r.statut), 1.1],
    ],
  }),
  identites: rapport({
    titre: "Fiches d'identité",
    description: "Pèlerins inscrits et état de leur fiche",
    groupe: "Communauté",
    roles: EQUIPE,
    modele: FicheIdentite,
    date: "dateSoumission",
    colonnes: [
      ["Nom complet", (f) => [f.nom, f.postnom, f.prenom].filter(Boolean).join(" "), 2.4],
      ["Sexe", (f) => f.sexe, 0.9],
      ["Téléphone", (f) => f.tel, 1.3],
      ["Email", (f) => f.email, 2.2],
      ["Paroisse", (f) => f.paroisse, 1.5],
      ["Approuvée", (f) => ouiNon(f.approuve), 0.9],
      ["Soumise le", (f) => jourFr(f.dateSoumission), 1],
    ],
  }),
  messages: rapport({
    titre: "Messages reçus",
    description: "Messages du formulaire de contact",
    groupe: "Communication",
    roles: EQUIPE,
    modele: Contact,
    date: "createdAt",
    colonnes: [
      ["Nom", (c) => c.nomComplet, 1.6],
      ["Email", (c) => c.email, 2],
      ["Sujet", (c) => c.sujet, 2],
      ["Message", (c) => c.message, 4],
      ["Répondu", (c) => ouiNon(c.repondu), 0.8],
      ["Reçu le", (c) => jourFr(c.createdAt), 1],
    ],
  }),
  abonnes: rapport({
    titre: "Abonnés à la newsletter",
    description: "Contacts et état de l'abonnement",
    groupe: "Communication",
    roles: EQUIPE,
    modele: Abonne,
    date: "dateAbonnement",
    colonnes: [
      ["Nom", (a) => a.nomComplet, 2],
      ["Email", (a) => a.email, 3],
      ["Statut", (a) => STATUTS(a.statut), 1],
      ["Abonné le", (a) => jourFr(a.dateAbonnement), 1],
      ["Désabonné le", (a) => jourFr(a.dateDesabonnement), 1],
    ],
  }),
  newsletters: rapport({
    titre: "Newsletters",
    description: "Campagnes créées, programmées et envoyées",
    groupe: "Communication",
    roles: EQUIPE,
    modele: Newsletter,
    date: "createdAt",
    options: { attributes: { exclude: ["contenu"] } },
    colonnes: [
      ["Titre", (x) => x.titreInterne, 2.5],
      ["Objet", (x) => x.objetMail, 3],
      ["Statut", (x) => STATUTS(x.statut), 1],
      ["Créée le", (x) => jourFr(x.createdAt), 1],
      ["Envoyée le", (x) => jourFr(x.dateEnvoi), 1],
    ],
  }),
  pointage: rapport({
    titre: "Pointage",
    description: "Sessions de travail et durées",
    groupe: "Organisation",
    roles: EQUIPE,
    modele: Pointage,
    date: "date",
    dateSeule: true,
    options: {
      include: [
        { model: ProfilPointage, as: "profil", attributes: ["nomComplet", "fonction"] },
      ],
    },
    colonnes: [
      ["Nom", (p) => p.profil?.nomComplet, 2],
      ["Fonction", (p) => p.profil?.fonction, 1.6],
      ["Date", (p) => jourFr(p.date), 1],
      ["Arrivée", (p) => heure(p.heureDebut), 0.9],
      ["Départ", (p) => heure(p.heureFin), 0.9],
      ["Durée", (p) => duree(p.dureeMinutes), 1],
      ["Note", (p) => p.note, 2],
    ],
  }),
  taches: rapport({
    titre: "Tâches",
    description: "Tâches, priorités et échéances",
    groupe: "Organisation",
    roles: EQUIPE,
    modele: Tache,
    date: "createdAt",
    colonnes: [
      ["Titre", (t) => t.titre, 3],
      ["Priorité", (t) => ({ basse: "Basse", normale: "Normale", haute: "Haute" })[t.priorite], 1],
      ["Statut", (t) => STATUTS(t.statut), 1],
      ["Échéance", (t) => jourFr(t.echeance), 1],
      ["Créée le", (t) => jourFr(t.createdAt), 1],
    ],
  }),
  utilisateurs: rapport({
    titre: "Utilisateurs",
    description: "Comptes, rôles et dernières connexions",
    groupe: "Administration",
    roles: ADMIN,
    modele: Utilisateur,
    date: "createdAt",
    options: { attributes: { exclude: ["password"] } },
    colonnes: [
      ["Nom", (u) => u.nomComplet, 2],
      ["Email", (u) => u.email, 2.6],
      ["Rôle", (u) => ROLES(u.role), 1.2],
      ["Dernière connexion", (u) => instantFr(u.derniereConnexion) || "Jamais", 1.5],
      ["Créé le", (u) => jourFr(u.createdAt), 1],
    ],
  }),
  visites: {
    titre: "Visites du site",
    description: "Pages vues et visiteurs, jour par jour",
    groupe: "Administration",
    roles: ADMIN,
    periode: true,
    lignes: async ({ debut, fin }) => {
      const visites = await Visite.findAll({
        where: filtrePeriode("createdAt", debut, fin),
        attributes: ["createdAt", "empreinte", "chemin", "pays"],
        order: [["createdAt", "DESC"]],
        raw: true,
      });
      const jours = new Map();
      for (const v of visites) {
        const cle = jourFr(v.createdAt);
        if (!jours.has(cle)) {
          jours.set(cle, { cle, vues: 0, visiteurs: new Set(), pages: {}, pays: new Set() });
        }
        const j = jours.get(cle);
        j.vues += 1;
        j.visiteurs.add(v.empreinte);
        if (v.pays) j.pays.add(v.pays);
        j.pages[v.chemin] = (j.pages[v.chemin] || 0) + 1;
      }
      return [...jours.values()];
    },
    colonnes: [
      ["Jour", (j) => j.cle, 1],
      ["Visiteurs", (j) => j.visiteurs.size, 1],
      ["Pages vues", (j) => j.vues, 1],
      ["Page la plus vue", (j) => Object.entries(j.pages).sort((a, b) => b[1] - a[1])[0]?.[0], 2.5],
      ["Pays", (j) => [...j.pays].join(", "), 2],
    ],
  },
  connexions: rapport({
    titre: "Connexions",
    description: "Connexions réussies et refusées à l'administration",
    groupe: "Administration",
    roles: ADMIN,
    modele: TentativeConnexion,
    date: "createdAt",
    colonnes: [
      ["Date", (t) => instantFr(t.createdAt), 1.3],
      ["Email", (t) => t.email, 2.4],
      ["Résultat", (t) => (t.reussie ? "Réussie" : "Refusée"), 1],
      ["Adresse IP", (t) => t.ip, 1.5],
      ["Pays", (t) => t.pays, 0.7],
      ["Appareil", (t) => [t.navigateur, t.systeme].filter(Boolean).join(", "), 1.6],
    ],
  }),
  journal: rapport({
    titre: "Journal d'activité",
    description: "Actions effectuées dans l'administration",
    groupe: "Administration",
    roles: ADMIN,
    modele: JournalActivite,
    date: "createdAt",
    colonnes: [
      ["Date", (j) => instantFr(j.createdAt), 1.3],
      ["Utilisateur", (j) => j.nomUtilisateur, 1.6],
      ["Action", (j) => j.action, 1.3],
      ["Module", (j) => j.module, 1.2],
      ["Élément", (j) => j.cible, 3],
      ["Adresse IP", (j) => j.ip, 1.3],
    ],
  }),
};

/** Calcule un rapport : titres de colonnes, largeurs et valeurs affichables. */
export const construireRapport = async (cle, { debut, fin } = {}) => {
  const def = RAPPORTS[cle];
  const lignes = await def.lignes({ debut, fin });
  return {
    cle,
    titre: def.titre,
    colonnes: def.colonnes.map(([titre, , poids]) => ({ titre, poids })),
    lignes: lignes.map((l) =>
      def.colonnes.map(([, valeur]) => {
        const v = valeur(l);
        return v === null || v === undefined ? "" : v;
      }),
    ),
    periode:
      def.periode && (debut || fin)
        ? [debut && `du ${jourFr(debut)}`, fin && `au ${jourFr(fin)}`].filter(Boolean).join(" ")
        : null,
  };
};
