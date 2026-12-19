import fs from "fs/promises";
import path from "path";
import { Op } from "sequelize";
import slugify from "slugify";
import { ORIGINES } from "../config/origines.js";
import db from "../database/db.js";
import {
  Categorie,
  Dossier,
  Evenement,
  Fichier,
  Utilisateur,
} from "../models/index.model.js";
import { deleteFile } from "../utils/deletefile.js";
import { filtreTexte, lirePagination } from "../utils/liste.js";
import {
  isPubliclyAvailable,
  resolveSafeAbsolutePath,
} from "./fichier.controller.js";

const VUES = ["dossier", "recents", "favoris", "publies", "corbeille"];

const premierMime = db.literal(
  "JSON_UNQUOTE(JSON_EXTRACT(`Fichier`.`fichiers`, '$[0].typeMime'))",
);
const mime = (motif) => db.where(premierMime, { [Op.like]: motif });
const DOCUMENTS = [
  "%word%",
  "%excel%",
  "%spreadsheet%",
  "%powerpoint%",
  "%presentation%",
  "%opendocument%",
  "text/%",
];
const TYPES = {
  image: () => mime("image/%"),
  video: () => mime("video/%"),
  audio: () => mime("audio/%"),
  pdf: () => mime("application/pdf"),
  document: () => ({ [Op.or]: DOCUMENTS.map(mime) }),
  archive: () => ({ [Op.or]: ["%zip%", "%rar%", "%7z%", "%tar%"].map(mime) }),
};

const TRIS = { nom: "nomReference", date: "updatedAt", taille: "tailleTotale" };

const inclusions = [
  {
    model: Utilisateur,
    as: "createur",
    attributes: ["idUtilisateur", "nomComplet"],
  },
  { model: Categorie, as: "categorie", attributes: ["idCategorie", "nomCategorie"] },
  { model: Dossier, as: "dossier", attributes: ["idDossier", "nom"] },
  { model: Evenement, as: "evenement", attributes: ["idEvenement", "titre"] },
];

const entiers = (valeur) =>
  [].concat(valeur ?? []).map(Number).filter((n) => Number.isInteger(n) && n > 0);

const nomValide = (nom) => {
  const n = String(nom ?? "").trim().replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ");
  return n.slice(0, 150) || null;
};

/** Identifiants d'un ensemble de dossiers et de tous leurs sous-dossiers. */
const descendants = async (ids) => {
  const tous = await Dossier.findAll({ attributes: ["idDossier", "idParent"] });
  const enfants = new Map();
  for (const d of tous) {
    if (!enfants.has(d.idParent)) enfants.set(d.idParent, []);
    enfants.get(d.idParent).push(d.idDossier);
  }
  const vus = new Set();
  const pile = [...ids];
  while (pile.length) {
    const id = pile.pop();
    if (vus.has(id)) continue;
    vus.add(id);
    pile.push(...(enfants.get(id) || []));
  }
  return [...vus];
};

const filAriane = async (idDossier) => {
  const chemin = [];
  let id = idDossier;
  while (id && chemin.length < 30) {
    const d = await Dossier.findByPk(id);
    if (!d) break;
    chemin.unshift({ idDossier: d.idDossier, nom: d.nom });
    id = d.idParent;
  }
  return chemin;
};

const compterContenu = async (dossiers) => {
  const ids = dossiers.map((d) => d.idDossier);
  if (!ids.length) return new Map();
  const [fichiers, sousDossiers] = await Promise.all([
    Fichier.count({ where: { idDossier: ids, supprimeLe: null }, group: ["idDossier"] }),
    Dossier.count({ where: { idParent: ids, supprimeLe: null }, group: ["idParent"] }),
  ]);
  const total = new Map(ids.map((id) => [id, 0]));
  for (const f of fichiers) total.set(f.idDossier, total.get(f.idDossier) + f.count);
  for (const d of sousDossiers) total.set(d.idParent, total.get(d.idParent) + d.count);
  return total;
};

/** Contenu d'un dossier ou d'une vue (récents, favoris, publiés, corbeille). */
export const explorer = async (req, res) => {
  const vue = VUES.includes(req.query.vue) ? req.query.vue : "dossier";
  const idDossier = Number(req.query.dossier) || null;
  const q = (req.query.q || "").toString().trim();
  const p = lirePagination({ page: 1, ...req.query }, 40);

  if (idDossier && !(await Dossier.findByPk(idDossier))) {
    return res.status(404).json({ message: "Dossier introuvable." });
  }

  const corbeille = vue === "corbeille";
  const etat = { supprimeLe: corbeille ? { [Op.ne]: null } : null };
  // Une recherche porte sur tout le disque, sinon sur le dossier ouvert.
  const emplacement = vue === "dossier" && !q ? { idDossier } : {};
  const type = TYPES[req.query.type]?.();

  const where = {
    [Op.and]: [
      etat,
      emplacement,
      filtreTexte(q, ["nomReference", "description"]),
      vue === "favoris" ? { favori: true } : {},
      vue === "publies" ? { statut: { [Op.in]: ["publie", "programme"] } } : {},
      ...(type ? [type] : []),
    ],
  };

  const tri = TRIS[req.query.tri] || (vue === "dossier" ? "nomReference" : "updatedAt");
  const ordre = req.query.ordre === "asc" || req.query.ordre === "desc"
    ? req.query.ordre.toUpperCase()
    : tri === "nomReference" ? "ASC" : "DESC";

  const montrerDossiers = (vue === "dossier" || corbeille) && !type && p.page === 1;
  const [{ count, rows }, dossiers] = await Promise.all([
    Fichier.findAndCountAll({
      where,
      include: inclusions,
      order: [[tri, ordre]],
      limit: p.limit,
      offset: p.offset,
    }),
    montrerDossiers
      ? Dossier.findAll({
          where: {
            ...etat,
            ...(corbeille || q ? {} : { idParent: idDossier }),
            ...filtreTexte(q, ["nom"]),
          },
          order: [["nom", "ASC"]],
        })
      : [],
  ]);

  // Dans la corbeille, seul le dossier supprimé apparaît, pas son contenu.
  const idsSupprimes = new Set(dossiers.map((d) => d.idDossier));
  const dossiersVisibles = corbeille
    ? dossiers.filter((d) => !idsSupprimes.has(d.idParent))
    : dossiers;
  const fichiers = corbeille
    ? rows.filter((f) => !idsSupprimes.has(f.idDossier))
    : rows;

  const contenu = await compterContenu(dossiersVisibles);
  return res.status(200).json({
    chemin: vue === "dossier" && !q ? await filAriane(idDossier) : [],
    dossiers: dossiersVisibles.map((d) => ({
      ...d.toJSON(),
      nombreElements: contenu.get(d.idDossier) || 0,
    })),
    fichiers,
    total: count,
    page: p.page,
    pages: Math.max(Math.ceil(count / p.limit), 1),
  });
};

/** Tous les dossiers actifs, pour choisir une destination. */
export const getArborescence = async (req, res) => {
  const dossiers = await Dossier.findAll({
    where: { supprimeLe: null },
    attributes: ["idDossier", "nom", "idParent", "couleur"],
    order: [["nom", "ASC"]],
  });
  return res.status(200).json({ dossiers });
};

const dossierActif = (id) =>
  id ? Dossier.findOne({ where: { idDossier: id, supprimeLe: null } }) : null;

const nomDejaPris = (nom, idParent, sauf) =>
  Dossier.findOne({
    where: {
      nom,
      idParent,
      supprimeLe: null,
      ...(sauf ? { idDossier: { [Op.ne]: sauf } } : {}),
    },
  });

export const createDossier = async (req, res) => {
  const nom = nomValide(req.body?.nom);
  const idParent = Number(req.body?.idParent) || null;
  if (!nom) return res.status(400).json({ message: "Donnez un nom au dossier." });
  if (idParent && !(await dossierActif(idParent))) {
    return res.status(404).json({ message: "Dossier parent introuvable." });
  }
  if (await nomDejaPris(nom, idParent)) {
    return res.status(409).json({ message: "Un dossier porte déjà ce nom ici." });
  }
  const dossier = await Dossier.create({
    nom,
    idParent,
    couleur: req.body?.couleur || null,
    createdBy: req.user?.idUtilisateur || null,
  });
  return res.status(201).json({ message: "Dossier créé", data: dossier });
};

export const updateDossier = async (req, res) => {
  const dossier = await dossierActif(Number(req.params.id));
  if (!dossier) return res.status(404).json({ message: "Dossier introuvable." });
  if (req.body?.nom !== undefined) {
    const nom = nomValide(req.body.nom);
    if (!nom) return res.status(400).json({ message: "Donnez un nom au dossier." });
    if (await nomDejaPris(nom, dossier.idParent, dossier.idDossier)) {
      return res.status(409).json({ message: "Un dossier porte déjà ce nom ici." });
    }
    dossier.nom = nom;
  }
  if (req.body?.couleur !== undefined) dossier.couleur = req.body.couleur || null;
  await dossier.save();
  return res.status(200).json({ message: "Dossier modifié", data: dossier });
};

const slugUnique = async (nom) => {
  const base = slugify(nom, { lower: true, strict: true }).slice(0, 150) || "fichier";
  for (let n = 1; ; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await Fichier.findOne({ where: { slug }, attributes: ["idFichier"] }))) {
      return slug;
    }
  }
};

export const envoyerFichiers = async (req, res) => {
  const recus = req.files || [];
  const idDossier = Number(req.body?.idDossier) || null;
  if (!recus.length) {
    return res.status(400).json({ message: "Choisissez au moins un fichier." });
  }
  if (idDossier && !(await dossierActif(idDossier))) {
    await Promise.all(recus.map((f) => deleteFile(f.path)));
    return res.status(404).json({ message: "Dossier introuvable." });
  }
  const crees = [];
  for (const f of recus) {
    const nom = nomValide(path.parse(f.originalname).name) || "Sans titre";
    crees.push(
      await Fichier.create({
        nomReference: nom,
        slug: await slugUnique(nom),
        idDossier,
        statut: "brouillon",
        fichiers: [
          {
            nomOriginal: f.originalname,
            nomStocke: f.filename,
            chemin: f.path.replace(/\\/g, "/"),
            typeMime: f.mimetype,
            taille: f.size,
          },
        ],
        nombreFichiers: 1,
        tailleTotale: f.size,
        createdBy: req.user?.idUtilisateur || null,
      }),
    );
  }
  req.cibleJournal = `${crees.length} fichier${crees.length > 1 ? "s" : ""} : ${crees.map((c) => c.nomReference).join(", ")}`.slice(0, 250);
  return res.status(201).json({
    message: `${crees.length} fichier${crees.length > 1 ? "s ajoutés" : " ajouté"}`,
    data: crees,
  });
};

/** Renommer, mettre en favori, publier ou rattacher à un événement. */
export const updateElement = async (req, res) => {
  const fichier = await Fichier.findOne({
    where: { idFichier: req.params.id, supprimeLe: null },
  });
  if (!fichier) return res.status(404).json({ message: "Fichier introuvable." });
  const c = req.body || {};

  if (c.nom !== undefined) {
    const nom = nomValide(c.nom);
    if (!nom) return res.status(400).json({ message: "Donnez un nom au fichier." });
    fichier.nomReference = nom;
  }
  if (c.description !== undefined) {
    fichier.description = String(c.description || "").trim() || null;
  }
  if (c.favori !== undefined) fichier.favori = c.favori === true;
  if (c.idCategorie !== undefined) fichier.idCategorie = Number(c.idCategorie) || null;
  if (["lecture", "telechargement"].includes(c.modeAcces)) fichier.modeAcces = c.modeAcces;
  if (["brouillon", "publie", "archive"].includes(c.statut)) {
    fichier.statut = c.statut;
    if (c.statut === "publie" && !fichier.datePublication) {
      fichier.datePublication = new Date();
    }
  }
  if (c.idEvenement !== undefined) {
    const id = Number(c.idEvenement) || null;
    if (id && !(await Evenement.findByPk(id, { attributes: ["idEvenement"] }))) {
      return res.status(404).json({ message: "Événement introuvable." });
    }
    fichier.idEvenement = id;
    fichier.lienEvenement = id
      ? c.lienEvenement === "recit" ? "recit" : "compte_rendu"
      : null;
  }
  await fichier.save();
  await fichier.reload({ include: inclusions });
  return res.status(200).json({ message: "Fichier mis à jour", data: fichier });
};

const lireSelection = (req) => ({
  dossiers: entiers(req.body?.dossiers),
  fichiers: entiers(req.body?.fichiers),
});

export const deplacer = async (req, res) => {
  const { dossiers, fichiers } = lireSelection(req);
  const destination = Number(req.body?.destination) || null;
  if (destination && !(await dossierActif(destination))) {
    return res.status(404).json({ message: "Dossier de destination introuvable." });
  }
  if (destination && (await descendants(dossiers)).includes(destination)) {
    return res
      .status(400)
      .json({ message: "Un dossier ne peut pas être déplacé dans lui-même." });
  }
  await Dossier.update({ idParent: destination }, { where: { idDossier: dossiers } });
  await Fichier.update({ idDossier: destination }, { where: { idFichier: fichiers } });
  req.actionJournal = "déplacement";
  req.cibleJournal = `${dossiers.length + fichiers.length} élément(s)`;
  return res.status(200).json({ message: "Éléments déplacés" });
};

export const mettreCorbeille = async (req, res) => {
  const { dossiers, fichiers } = lireSelection(req);
  const supprimeLe = new Date();
  const tous = await descendants(dossiers);
  await Dossier.update({ supprimeLe }, { where: { idDossier: tous, supprimeLe: null } });
  await Fichier.update(
    { supprimeLe },
    {
      where: {
        supprimeLe: null,
        [Op.or]: [{ idFichier: fichiers }, { idDossier: tous }],
      },
    },
  );
  req.actionJournal = "mise à la corbeille";
  req.cibleJournal = `${dossiers.length + fichiers.length} élément(s)`;
  return res.status(200).json({ message: "Placé dans la corbeille" });
};

export const restaurer = async (req, res) => {
  const { dossiers, fichiers } = lireSelection(req);
  const tous = await descendants(dossiers);
  await Dossier.update({ supprimeLe: null }, { where: { idDossier: tous } });
  await Fichier.update(
    { supprimeLe: null },
    { where: { [Op.or]: [{ idFichier: fichiers }, { idDossier: tous }] } },
  );

  // Un élément dont l'emplacement n'existe plus revient à la racine.
  const actifs = (
    await Dossier.findAll({ where: { supprimeLe: null }, attributes: ["idDossier"] })
  ).map((d) => d.idDossier);
  const perdu = { [Op.and]: [{ [Op.ne]: null }, { [Op.notIn]: actifs.length ? actifs : [0] }] };
  await Dossier.update({ idParent: null }, { where: { idDossier: dossiers, idParent: perdu } });
  await Fichier.update({ idDossier: null }, { where: { idFichier: fichiers, idDossier: perdu } });
  req.actionJournal = "restauration";
  req.cibleJournal = `${dossiers.length + fichiers.length} élément(s)`;
  return res.status(200).json({ message: "Éléments restaurés" });
};

const effacer = async (whereFichiers, idsDossiers) => {
  const lignes = await Fichier.findAll({ where: whereFichiers });
  for (const ligne of lignes) {
    for (const f of ligne.fichiers || []) await deleteFile(f.chemin);
    await ligne.destroy();
  }
  await Dossier.destroy({ where: { idDossier: idsDossiers } });
  return lignes.length;
};

/** Suppression définitive, possible uniquement depuis la corbeille. */
export const supprimerDefinitivement = async (req, res) => {
  const { dossiers, fichiers } = lireSelection(req);
  const tous = req.body?.tout === true
    ? (
        await Dossier.findAll({
          where: { supprimeLe: { [Op.ne]: null } },
          attributes: ["idDossier"],
        })
      ).map((d) => d.idDossier)
    : await descendants(dossiers);
  const where = {
    supprimeLe: { [Op.ne]: null },
    ...(req.body?.tout === true
      ? {}
      : { [Op.or]: [{ idFichier: fichiers }, { idDossier: tous }] }),
  };
  const nombre = await effacer(where, tous);
  req.actionJournal = "suppression définitive";
  req.cibleJournal = `${nombre} fichier(s), ${tous.length} dossier(s)`;
  return res.status(200).json({ message: "Suppression définitive effectuée" });
};

export const dupliquer = async (req, res) => {
  const { fichiers } = lireSelection(req);
  const lignes = await Fichier.findAll({
    where: { idFichier: fichiers, supprimeLe: null },
  });
  for (const ligne of lignes) {
    const copies = [];
    for (const f of ligne.fichiers || []) {
      const source = resolveSafeAbsolutePath(f.chemin);
      if (!source) continue;
      const nomStocke = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(f.chemin)}`;
      const chemin = path.posix.join(path.posix.dirname(f.chemin), nomStocke);
      await fs.copyFile(source, path.resolve(process.cwd(), chemin));
      copies.push({ ...f, nomStocke, chemin });
    }
    const nom = `${ligne.nomReference} (copie)`.slice(0, 150);
    const reste = ligne.toJSON();
    for (const cle of ["idFichier", "createdAt", "updatedAt"]) delete reste[cle];
    await Fichier.create({
      ...reste,
      nomReference: nom,
      slug: await slugUnique(nom),
      statut: "brouillon",
      favori: false,
      fichiers: copies,
      createdBy: req.user?.idUtilisateur || null,
    });
  }
  return res.status(201).json({ message: "Copie créée" });
};

/** Affiche un fichier dans le navigateur (aperçu de l'administration). */
export const apercu = async (req, res) => {
  const ligne = await Fichier.findByPk(req.params.id);
  const f = ligne?.fichiers?.[Number(req.params.index) || 0];
  const absolu = f && resolveSafeAbsolutePath(f.chemin);
  if (!absolu) return res.status(404).json({ message: "Fichier introuvable." });
  res.set("Content-Type", f.typeMime || "application/octet-stream");
  res.set("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(f.nomOriginal || "fichier")}`);
  res.set("X-Content-Type-Options", "nosniff");
  // L'administration affiche l'aperçu dans une page d'un autre domaine ; une
  // page HTML ou un SVG envoyé ne doit exécuter aucun script sur le nôtre.
  const isole = /html|svg|xml/i.test(f.typeMime || "")
    ? "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; "
    : "";
  res.removeHeader("X-Frame-Options");
  res.set("Content-Security-Policy", `${isole}frame-ancestors ${ORIGINES.join(" ")}`);
  return res.sendFile(absolu);
};

/**
 * Accès direct à `/uploads/disque/...` : réservé aux documents publiés. Les
 * autres se consultent par les routes authentifiées.
 */
export const proteger = async (req, res, next) => {
  const nom = path.basename(decodeURIComponent(req.path));
  const ligne = /^[\w.-]+$/.test(nom)
    ? await Fichier.findOne({
        where: db.where(
          db.fn("JSON_SEARCH", db.col("fichiers"), "one", nom),
          { [Op.ne]: null },
        ),
      })
    : null;
  if (isPubliclyAvailable(ligne)) return next();
  return res.status(404).json({ message: "Fichier introuvable." });
};
