import { RAPPORTS, construireRapport } from "../services/rapports.service.js";
import { exporterExcel, exporterPdf } from "../utils/rapport-export.js";
import { aujourdhui } from "../utils/dates.js";

const TAILLE_APERCU = 25;
const iso = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : undefined);

/** Rapports accessibles au compte connecté. */
export const getCatalogue = (req, res) =>
  res.status(200).json({
    rapports: Object.entries(RAPPORTS)
      .filter(([, r]) => r.roles.includes(req.user.role))
      .map(([cle, r]) => ({
        cle,
        titre: r.titre,
        description: r.description,
        groupe: r.groupe,
        periode: r.periode,
      })),
  });

export const getRapport = async (req, res) => {
  const { cle } = req.params;
  const def = Object.hasOwn(RAPPORTS, cle) ? RAPPORTS[cle] : null;
  if (!def) return res.status(404).json({ message: "Rapport inconnu." });
  if (!def.roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Accès refusé: permission insuffisant" });
  }
  const debut = iso(req.query.debut);
  const fin = iso(req.query.fin);
  if (debut && fin && fin < debut) {
    return res
      .status(400)
      .json({ message: "La date de fin doit suivre la date de début." });
  }

  const rapport = await construireRapport(cle, { debut, fin });
  const { format } = req.query;
  const nom = `${cle.replace(/_/g, "-")}-${aujourdhui()}`;

  if (format === "pdf") {
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${nom}.pdf"`);
    return exporterPdf(res, rapport);
  }
  if (format === "xlsx") {
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${nom}.xlsx"`);
    await exporterExcel(res, rapport);
    return res.end();
  }
  return res.status(200).json({
    ...rapport,
    total: rapport.lignes.length,
    lignes: rapport.lignes.slice(0, TAILLE_APERCU),
  });
};
