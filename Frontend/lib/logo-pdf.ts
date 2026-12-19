import { mediaUrl } from "./media";
import { LOGO_DEFAUT } from "./parametres";

const versPng = (src: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const echelle = Math.min(400 / Math.max(image.width, image.height), 1);
      const toile = document.createElement("canvas");
      toile.width = image.width * echelle;
      toile.height = image.height * echelle;
      const ctx = toile.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      ctx.drawImage(image, 0, 0, toile.width, toile.height);
      return resolve(toile.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });

/** Logo du site en PNG, utilisable dans un PDF généré par le navigateur. */
export const logoPourPdf = async (logo?: string): Promise<string> => {
  const src = mediaUrl(logo);
  if (src) {
    try {
      return await versPng(src);
    } catch {
      // Logo personnalisé illisible : on garde celui d'origine.
    }
  }
  return versPng(LOGO_DEFAUT);
};
