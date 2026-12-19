import { Router } from "express";
import {
  enregistrerVisite,
  getErreurs,
  getSante,
  getVisites,
  updateErreur,
} from "../controllers/supervision.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

/**
 * @swagger
 * tags:
 *   name: Supervision
 *   description: Visites du site et santé du système
 */

const supervisionRouter = Router();
const admin = [authenticationJWT, authorizeRoles("admin")];

/**
 * @swagger
 * /api/supervision/visite:
 *   post:
 *     summary: Enregistrer une page vue ({ chemin, titre, provenance })
 *     tags: [Supervision]
 *     responses:
 *       204: { description: Reçue }
 * /api/supervision/visites:
 *   get:
 *     summary: Fréquentation du site (admin)
 *     tags: [Supervision]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: query, name: jours, schema: { type: integer, enum: [1, 7, 30, 90, 365] } }]
 *     responses:
 *       200: { description: Totaux, évolution, pages, pays, appareils, provenances }
 * /api/supervision/sante:
 *   get:
 *     summary: État de l'API, de la base et du serveur (admin)
 *     tags: [Supervision]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: État du système }
 * /api/supervision/erreurs:
 *   get:
 *     summary: Erreurs de l'API regroupées (admin)
 *     tags: [Supervision]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ erreurs, total, page, pages }" }
 * /api/supervision/erreurs/{id}:
 *   patch:
 *     summary: Marquer une erreur comme résolue ({ resolue })
 *     tags: [Supervision]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200: { description: Erreur mise à jour }
 */
supervisionRouter.post("/visite", enregistrerVisite);
supervisionRouter.get("/visites", ...admin, getVisites);
supervisionRouter.get("/sante", ...admin, getSante);
supervisionRouter.get("/erreurs", ...admin, getErreurs);
supervisionRouter.patch("/erreurs/:id", ...admin, updateErreur);

export default supervisionRouter;
