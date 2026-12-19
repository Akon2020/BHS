import multer from "multer";
import fs from "fs";
import path from "path";

const dossierMap = {
  avatar: "uploads/avatars",
  image: "uploads/images",
  images: "uploads/galeries",
  site: "uploads/site",
  photo: "uploads/temoignages",
  disque: "uploads/disque",
  autre: "uploads/autres",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dossier = dossierMap[file.fieldname] || "uploads/autres";
    if (!fs.existsSync(dossier)) {
      fs.mkdirSync(dossier, { recursive: true });
    }
    cb(null, dossier);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const IMAGES_AUTORISEES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const filtreImages = (req, file, cb) => {
  // Le type annoncé ne suffit pas : l'extension décide de la façon dont le
  // fichier sera servi ensuite.
  const extensionValide = /\.(jpe?g|png|webp|gif)$/i.test(file.originalname);
  if (IMAGES_AUTORISEES.includes(file.mimetype) && extensionValide) {
    return cb(null, true);
  }
  cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
};

/**
 * Enveloppe un middleware Multer d'images : les erreurs de validation
 * renvoient un 400 lisible au lieu d'une erreur serveur.
 */
const avecErreursLisibles = (middleware, { tailleMo, maxFichiers }) => {
  const messages = {
    LIMIT_FILE_SIZE:
      maxFichiers > 1
        ? `Chaque image doit faire ${tailleMo} Mo maximum.`
        : `L'image doit faire ${tailleMo} Mo maximum.`,
    LIMIT_FILE_COUNT: `${maxFichiers} image(s) maximum par envoi.`,
    LIMIT_UNEXPECTED_FILE:
      "Seules les images JPG, PNG, WEBP ou GIF sont acceptées.",
  };
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      const message =
        err instanceof multer.MulterError
          ? messages[err.code] || "Fichier refusé."
          : "Erreur lors de l'envoi de l'image.";
      return res.status(400).json({ message });
    });
  };
};

/** Images de galerie (champ `images`) : 10 Mo max par fichier, 30 max. */
export const uploadImagesGalerie = avecErreursLisibles(
  multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024, files: 30 },
    fileFilter: filtreImages,
  }).fields([{ name: "images", maxCount: 30 }]),
  { tailleMo: 10, maxFichiers: 30 },
);

/** Photo de profil (champ `avatar`) : une image, 5 Mo max. */
export const uploadAvatar = avecErreursLisibles(
  multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: filtreImages,
  }).single("avatar"),
  { tailleMo: 5, maxFichiers: 1 },
);

/** Une image seule dans le champ indiqué : 10 Mo max. */
export const uploadImageUnique = (champ, tailleMo = 10) =>
  avecErreursLisibles(
    multer({
      storage,
      limits: { fileSize: tailleMo * 1024 * 1024, files: 1 },
      fileFilter: filtreImages,
    }).single(champ),
    { tailleMo, maxFichiers: 1 },
  );

// Formats exécutables par un navigateur ou un serveur : jamais stockés.
const EXTENSIONS_REFUSEES =
  /\.(html?|xhtml|svg|js|mjs|cjs|php\d?|phtml|phar|jsp|asp|aspx|cgi|sh|bat|cmd|ps1|exe|msi|dll|com|scr|htaccess)$/i;

/** Documents du gestionnaire de fichiers : 100 Mo max, 50 par envoi. */
export const uploadDisque = (req, res, next) => {
  multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024, files: 50 },
    fileFilter: (_req, file, cb) => {
      // Multer lit les noms en latin1 : rétablit les accents.
      file.originalname = Buffer.from(file.originalname, "latin1").toString("utf8");
      if (EXTENSIONS_REFUSEES.test(file.originalname)) {
        return cb(
          Object.assign(new Error("format"), { nomFichier: file.originalname }),
        );
      }
      return cb(null, true);
    },
  }).array("disque", 50)(req, res, (err) => {
    if (!err) return next();
    const message =
      err.message === "format"
        ? `Le format de « ${err.nomFichier} » n'est pas accepté.`
        : {
            LIMIT_FILE_SIZE: "Chaque fichier doit faire 100 Mo maximum.",
            LIMIT_FILE_COUNT: "50 fichiers maximum par envoi.",
          }[err.code] || "Erreur lors de l'envoi des fichiers.";
    return res.status(400).json({ message });
  });
};

const upload = multer({ storage });

export default upload;
