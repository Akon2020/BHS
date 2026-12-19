import {
  Abonne,
  Anniversaire,
  Blog,
  Commentaire,
  Contact,
  DemandePriere,
  Don,
  Dossier,
  Equipe,
  Evenement,
  FicheIdentite,
  Fichier,
  Galerie,
  Newsletter,
  RendezVous,
  Tache,
  Temoignage,
  Utilisateur,
} from "../models/index.model.js";
import { filtreTexte } from "../utils/liste.js";

const EQUIPE = ["admin", "editeur"];
const TOUS = ["admin", "editeur", "membre"];
const date = (d) => (d ? new Date(d).toLocaleDateString("fr-FR") : "");
const filtre = (page, q) => `/admin/${page}?q=${encodeURIComponent(q.slice(0, 60))}`;

/**
 * Sources explorées. `presenter` renvoie le titre, le détail et le lien d'un
 * résultat ; les écrans sans page de détail s'ouvrent sur la liste filtrée.
 */
const SOURCES = [
  {
    libelle: "Articles",
    icone: "document",
    roles: EQUIPE,
    modele: Blog,
    champs: ["titre", "extrait", "tags"],
    presenter: (b) => [b.titre, b.statut === "publie" ? "Publié" : "Brouillon", `/admin/blog/view/${b.idBlog}`],
  },
  {
    libelle: "Événements",
    icone: "calendrier",
    roles: EQUIPE,
    modele: Evenement,
    champs: ["titre", "lieu", "description"],
    presenter: (e) => [e.titre, `${date(e.dateEvenement)} · ${e.lieu}`, `/admin/events/view/${e.idEvenement}`],
  },
  {
    libelle: "Albums",
    icone: "image",
    roles: EQUIPE,
    modele: Galerie,
    champs: ["titre", "description", "lieu"],
    presenter: (g) => [g.titre, date(g.dateActivite), `/admin/galerie/${g.idGalerie}`],
  },
  {
    libelle: "Dossiers",
    icone: "dossier",
    roles: EQUIPE,
    modele: Dossier,
    champs: ["nom"],
    where: { supprimeLe: null },
    presenter: (d) => [d.nom, "Dossier", `/admin/files?dossier=${d.idDossier}`],
  },
  {
    libelle: "Fichiers",
    icone: "document",
    roles: EQUIPE,
    modele: Fichier,
    champs: ["nomReference", "description"],
    where: { supprimeLe: null },
    presenter: (f) => [f.nomReference, f.fichiers?.[0]?.nomOriginal, `/admin/files/view/${f.idFichier}`],
  },
  {
    libelle: "Intentions de prière",
    icone: "flamme",
    roles: EQUIPE,
    modele: DemandePriere,
    champs: ["prenom", "email", "intention"],
    presenter: (p) => [p.intention.slice(0, 90), p.prenom || "Anonyme ou équipe", filtre("prieres", p.intention)],
  },
  {
    libelle: "Anniversaires",
    icone: "gateau",
    roles: EQUIPE,
    modele: Anniversaire,
    champs: ["nom", "email", "typeAutre"],
    presenter: (a) => [a.nom, `${a.jour}/${a.mois}`, filtre("anniversaires", a.nom)],
  },
  {
    libelle: "Rendez-vous",
    icone: "horloge",
    roles: EQUIPE,
    modele: RendezVous,
    champs: ["nom", "email", "telephone", "motif"],
    presenter: (r) => [r.nom, date(r.date), filtre("agenda", r.nom)],
  },
  {
    libelle: "Messages",
    icone: "courrier",
    roles: EQUIPE,
    modele: Contact,
    champs: ["nomComplet", "email", "sujet", "message"],
    presenter: (c) => [c.sujet, c.nomComplet, `/admin/contact/view/${c.idContact}`],
  },
  {
    libelle: "Commentaires",
    icone: "message",
    roles: EQUIPE,
    modele: Commentaire,
    champs: ["nomComplet", "email", "contenu"],
    presenter: (c) => [c.contenu.slice(0, 90), c.nomComplet, filtre("comments", c.nomComplet)],
  },
  {
    libelle: "Témoignages",
    icone: "citation",
    roles: EQUIPE,
    modele: Temoignage,
    champs: ["auteur", "contenu"],
    presenter: (t) => [t.auteur, t.contenu.slice(0, 70), filtre("temoignages", t.auteur)],
  },
  {
    libelle: "Fiches d'identité",
    icone: "carte",
    roles: ["admin"],
    modele: FicheIdentite,
    champs: ["nom", "postnom", "prenom", "email", "tel"],
    presenter: (f) => [
      [f.nom, f.postnom, f.prenom].filter(Boolean).join(" "),
      f.email,
      `/admin/identities/view/${f.idFicheIdentite}`,
    ],
  },
  {
    libelle: "Newsletters",
    icone: "courrier",
    roles: ["admin"],
    modele: Newsletter,
    champs: ["titreInterne", "objetMail"],
    presenter: (x) => [x.titreInterne, x.objetMail, `/admin/newsletter/view/${x.idNewsletter}`],
  },
  {
    libelle: "Abonnés",
    icone: "users",
    roles: ["admin"],
    modele: Abonne,
    champs: ["nomComplet", "email"],
    presenter: (a) => [a.nomComplet, a.email, `/admin/abonnes/view/${a.idAbonne}`],
  },
  {
    libelle: "Dons",
    icone: "don",
    roles: EQUIPE,
    modele: Don,
    champs: ["nom", "email", "message"],
    presenter: (d) => [d.nom, d.montant ? `${d.montant} ${d.devise}` : d.email, filtre("dons", d.nom)],
  },
  {
    libelle: "Utilisateurs",
    icone: "users",
    roles: ["admin"],
    modele: Utilisateur,
    champs: ["nomComplet", "email"],
    presenter: (u) => [u.nomComplet, u.email, `/admin/users/${u.idUtilisateur}`],
  },
  {
    libelle: "Équipe",
    icone: "users",
    roles: TOUS,
    modele: Equipe,
    champs: ["nomComplet", "fonction"],
    presenter: (e) => [e.nomComplet, e.fonction, `/admin/team/${e.idEquipe}/view`],
  },
  {
    libelle: "Tâches",
    icone: "liste",
    roles: TOUS,
    modele: Tache,
    champs: ["titre", "description"],
    presenter: (t) => [t.titre, t.echeance ? `Échéance : ${date(t.echeance)}` : "", "/admin/taches"],
  },
];

/** Recherche dans toute l'administration, limitée aux droits du compte. */
export const rechercheAdmin = async (req, res) => {
  const q = (req.query.q || "").toString().trim().slice(0, 100);
  if (q.length < 2) return res.status(200).json({ query: q, groupes: [] });

  const groupes = await Promise.all(
    SOURCES.filter((s) => s.roles.includes(req.user.role)).map(async (s) => {
      const lignes = await s.modele.findAll({
        where: { ...s.where, ...filtreTexte(q, s.champs) },
        limit: 5,
        order: [[s.modele.primaryKeyAttribute, "DESC"]],
      });
      return {
        libelle: s.libelle,
        icone: s.icone,
        resultats: lignes.map((l) => {
          const [titre, detail, lien] = s.presenter(l);
          return {
            titre: String(titre || "").trim() || "Sans titre",
            detail: detail || "",
            lien,
          };
        }),
      };
    }),
  );
  return res
    .status(200)
    .json({ query: q, groupes: groupes.filter((g) => g.resultats.length) });
};
