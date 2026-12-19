import fs from "fs";
import path from "path";
import { parametres } from "../services/parametres.service.js";

/**
 * Chemin du logo pour les PDF : celui des paramètres si son format est pris
 * en charge (PNG ou JPG), sinon le logo d'origine.
 */
export const cheminLogo = () => {
  const { logo } = parametres("identite");
  if (logo && /^uploads\/.+\.(png|jpe?g)$/i.test(logo)) {
    const fichier = path.join(process.cwd(), logo);
    if (fs.existsSync(fichier)) return fichier;
  }
  return path.join(process.cwd(), "public", "logo-pdf.png");
};
