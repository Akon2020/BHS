import { Router } from "express";
import { getCatalogue, getRapport } from "../controllers/rapport.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

/**
 * @swagger
 * tags:
 *   name: Rapports
 *   description: Rapports exportables en PDF et en Excel
 */

const rapportRouter = Router();
rapportRouter.use(authenticationJWT, authorizeRoles("admin", "editeur"));

/**
 * @swagger
 * /api/rapports:
 *   get:
 *     summary: Rapports disponibles pour le compte connecté
 *     tags: [Rapports]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ rapports }" }
 * /api/rapports/{cle}:
 *   get:
 *     summary: Aperçu (JSON) ou fichier d'un rapport
 *     tags: [Rapports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: cle, required: true, schema: { type: string } }
 *       - { in: query, name: format, schema: { type: string, enum: [pdf, xlsx] } }
 *       - { in: query, name: debut, schema: { type: string, format: date } }
 *       - { in: query, name: fin, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: Aperçu ou fichier }
 *       404: { description: Rapport inconnu }
 */
rapportRouter.get("/", getCatalogue);
rapportRouter.get("/:cle", getRapport);

export default rapportRouter;
