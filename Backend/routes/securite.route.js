import { Router } from "express";
import {
  createBannissement,
  getBannissements,
  getConnexions,
  getJournal,
  leverBannissement,
} from "../controllers/securite.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

/**
 * @swagger
 * tags:
 *   name: Securite
 *   description: Connexions, bannissements et journal d'activité (admin)
 */

const securiteRouter = Router();
securiteRouter.use(authenticationJWT, authorizeRoles("admin"));

/**
 * @swagger
 * /api/securite/connexions:
 *   get:
 *     summary: Connexions réussies et refusées
 *     tags: [Securite]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: resultat, schema: { type: string, enum: [reussie, echec] } }
 *       - { in: query, name: q, schema: { type: string } }
 *       - { in: query, name: page, schema: { type: integer } }
 *     responses:
 *       200: { description: "{ connexions, total, page, pages }" }
 * /api/securite/journal:
 *   get:
 *     summary: Actions effectuées dans l'administration
 *     tags: [Securite]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ journal, total, page, pages }" }
 * /api/securite/bannissements:
 *   get:
 *     summary: Accès bloqués (IP, pays, comptes)
 *     tags: [Securite]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "{ bannissements, moi, total, page, pages }" }
 *   post:
 *     summary: Bloquer un accès ({ type, valeur, motif, dureeMinutes })
 *     tags: [Securite]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Accès bloqué }
 *       400: { description: Cible invalide ou soi-même }
 * /api/securite/bannissements/{id}:
 *   delete:
 *     summary: Rétablir un accès
 *     tags: [Securite]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200: { description: Accès rétabli }
 */
securiteRouter.get("/connexions", getConnexions);
securiteRouter.get("/journal", getJournal);
securiteRouter.get("/bannissements", getBannissements);
securiteRouter.post("/bannissements", createBannissement);
securiteRouter.delete("/bannissements/:id", leverBannissement);

export default securiteRouter;
