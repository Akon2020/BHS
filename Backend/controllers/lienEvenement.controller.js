import { Op } from "sequelize";
import { Blog, Evenement, Fichier, Galerie } from "../models/index.model.js";
import { isPubliclyAvailable } from "./fichier.controller.js";

const ATTRIBUTS = {
  galeries: ["idGalerie", "titre", "slug", "imageCouverture", "dateActivite", "statut"],
  articles: ["idBlog", "titre", "slug", "extrait", "imageUne", "statut"],
  documents: [
    "idFichier",
    "nomReference",
    "slug",
    "description",
    "lienEvenement",
    "statut",
    "datePublication",
    "supprimeLe",
    "modeAcces",
    "nombreFichiers",
    "tailleTotale",
  ],
};

const lireLiens = async (idEvenement) => {
  const [galeries, articles, documents] = await Promise.all([
    Galerie.findAll({ where: { idEvenement }, attributes: ATTRIBUTS.galeries }),
    Blog.findAll({ where: { idEvenement }, attributes: ATTRIBUTS.articles }),
    Fichier.findAll({
      where: { idEvenement, supprimeLe: null },
      attributes: ATTRIBUTS.documents,
    }),
  ]);
  return { galeries, articles, documents };
};

// Public : uniquement les contenus publiés d'un événement publié.
export const getLiensPublics = async (req, res) => {
  const evenement = await Evenement.findOne({
    where: { slug: req.params.slug, statut: { [Op.in]: ["publie", "termine"] } },
    attributes: ["idEvenement"],
  });
  if (!evenement) return res.status(404).json({ message: "Événement introuvable" });
  const { galeries, articles, documents } = await lireLiens(evenement.idEvenement);
  return res.status(200).json({
    galeries: galeries.filter((g) => g.statut === "publie"),
    articles: articles.filter((a) => a.statut === "publie"),
    documents: documents.filter(isPubliclyAvailable),
  });
};

export const getLiensAdmin = async (req, res) =>
  res.status(200).json(await lireLiens(Number(req.params.id)));

const ids = (v) => [].concat(v ?? []).map(Number).filter((n) => n > 0);

/** Remplace les contenus liés ; chaque liste est facultative. */
export const updateLiens = async (req, res) => {
  const idEvenement = Number(req.params.id);
  if (!(await Evenement.findByPk(idEvenement, { attributes: ["idEvenement"] }))) {
    return res.status(404).json({ message: "Événement introuvable" });
  }

  const remplacer = async (Modele, cle, liste, attache, detache, filtre = {}) => {
    if (liste === undefined) return;
    const choisis = ids(liste);
    await Modele.update(detache, {
      where: {
        idEvenement,
        ...filtre,
        ...(choisis.length ? { [cle]: { [Op.notIn]: choisis } } : {}),
      },
    });
    if (choisis.length) {
      await Modele.update(attache, { where: { [cle]: choisis } });
    }
  };

  const { galeries, articles, recits, comptesRendus } = req.body || {};
  const attache = { idEvenement };
  const detache = { idEvenement: null };
  await remplacer(Galerie, "idGalerie", galeries, attache, detache);
  await remplacer(Blog, "idBlog", articles, attache, detache);
  for (const [liste, lienEvenement] of [
    [recits, "recit"],
    [comptesRendus, "compte_rendu"],
  ]) {
    await remplacer(
      Fichier,
      "idFichier",
      liste,
      { idEvenement, lienEvenement },
      { idEvenement: null, lienEvenement: null },
      { lienEvenement },
    );
  }
  return res.status(200).json({
    message: "Contenus liés mis à jour",
    ...(await lireLiens(idEvenement)),
  });
};
