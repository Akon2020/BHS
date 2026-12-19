import { Router } from "express";
import {
  getListes,
  getParametresAdmin,
  getParametresPublics,
  resetParametres,
  testerEmail,
  updateParametres,
  uploadImageSite,
} from "../controllers/parametre.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";
import { uploadImageUnique } from "../middlewares/upload.middleware.js";
import { normalizeUploadPaths } from "../utils/normalizeUploadPaths.js";

/**
 * @swagger
 * tags:
 *   name: Parametres
 *   description: Réglages et contenus du site modifiables dans l'administration
 */

const parametreRouter = Router();
const admin = [authenticationJWT, authorizeRoles("admin")];

/**
 * @swagger
 * /api/parametres/public:
 *   get:
 *     summary: Réglages publics du site (sections modifiées uniquement)
 *     tags: [Parametres]
 *     responses:
 *       200: { description: "{ parametres: { section: valeurs } }" }
 */
parametreRouter.get("/public", getParametresPublics);

/**
 * @swagger
 * /api/parametres/listes:
 *   get:
 *     summary: Listes utilisées dans les formulaires (groupes d'anniversaire)
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ listes }" }
 */
parametreRouter.get("/listes", authenticationJWT, getListes);

/**
 * @swagger
 * /api/parametres:
 *   get:
 *     summary: Tous les réglages, sans les secrets (admin)
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ parametres, prives }" }
 */
parametreRouter.get("/", ...admin, getParametresAdmin);

/**
 * @swagger
 * /api/parametres/image:
 *   post:
 *     summary: Envoyer une image du site (logo, carrousel, page)
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               site: { type: string, format: binary }
 *     responses:
 *       201: { description: "{ chemin }" }
 */
parametreRouter.post(
  "/image",
  ...admin,
  uploadImageUnique("site"),
  normalizeUploadPaths,
  uploadImageSite,
);

/**
 * @swagger
 * /api/parametres/email/test:
 *   post:
 *     summary: Envoyer un email de test à l'administrateur connecté
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Email envoyé }
 *       502: { description: Configuration refusée par le serveur email }
 */
parametreRouter.post("/email/test", ...admin, testerEmail);

/**
 * @swagger
 * /api/parametres/{section}:
 *   put:
 *     summary: Enregistrer une section
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: section, required: true, schema: { type: string } }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { valeurs: { type: object } } }
 *     responses:
 *       200: { description: Section enregistrée }
 *   delete:
 *     summary: Rétablir les valeurs d'origine d'une section
 *     tags: [Parametres]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: section, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: Valeurs d'origine rétablies }
 */
parametreRouter.put("/:section", ...admin, updateParametres);
parametreRouter.delete("/:section", ...admin, resetParametres);

export default parametreRouter;
