import { Op } from "sequelize";

/**
 * Lit `page`, `limit` et `q` dans la requête. Renvoie `null` si `page` est
 * absent : la route garde alors son comportement historique (liste complète),
 * dont dépendent l'application mobile et les pages publiques.
 */
export const lirePagination = (query, limiteDefaut = 12) => {
  if (query.page === undefined) return null;
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit, 10) || limiteDefaut, 1),
    100,
  );
  return { page, limit, offset: (page - 1) * limit };
};

/** Condition `LIKE` sur plusieurs champs, ou objet vide sans texte saisi. */
export const filtreTexte = (q, champs) => {
  const texte = typeof q === "string" ? q.trim() : "";
  if (!texte) return {};
  const motif = `%${texte.replace(/[\\%_]/g, "\\$&")}%`;
  return { [Op.or]: champs.map((c) => ({ [c]: { [Op.like]: motif } })) };
};

/** Égalité ignorée quand la valeur est vide, "all" ou hors de la liste. */
export const filtreValeur = (champ, valeur, permises) => {
  if (!valeur || valeur === "all") return {};
  if (permises && !permises.includes(valeur)) return {};
  return { [champ]: valeur };
};

/** Bornes de dates (`debut` et `fin` au format AAAA-MM-JJ, inclusives). */
export const filtrePeriode = (champ, debut, fin) => {
  const valide = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  const bornes = {};
  if (valide(debut)) bornes[Op.gte] = new Date(`${debut}T00:00:00+02:00`);
  if (valide(fin)) bornes[Op.lte] = new Date(`${fin}T23:59:59+02:00`);
  return Object.getOwnPropertySymbols(bornes).length ? { [champ]: bornes } : {};
};

/**
 * Exécute une liste, paginée ou non selon la requête.
 * @returns {{ lignes: object[], meta: { total: number, page?: number, pages?: number } }}
 */
export const listerAvecPagination = async (Modele, query, options, limiteDefaut) => {
  const p = lirePagination(query, limiteDefaut);
  if (!p) {
    const lignes = await Modele.findAll(options);
    return { lignes, meta: { total: lignes.length } };
  }
  const { count, rows } = await Modele.findAndCountAll({
    ...options,
    distinct: true,
    limit: p.limit,
    offset: p.offset,
  });
  return {
    lignes: rows,
    meta: { total: count, page: p.page, pages: Math.max(Math.ceil(count / p.limit), 1) },
  };
};
