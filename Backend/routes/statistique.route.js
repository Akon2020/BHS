import { Router } from "express";
import { getStatistiques } from "../controllers/statistique.controller.js";
import { authenticationJWT } from "../middlewares/auth.middleware.js";

const statistiqueRouter = Router();

/**
 * @swagger
 * /api/statistiques/{section}:
 *   get:
 *     summary: Cartes de synthèse d'une section de l'administration
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: section, required: true, schema: { type: string } }]
 *     responses:
 *       200: { description: "{ cartes: [{ label, valeur, icone, ton, detail }] }" }
 *       403: { description: Rôle insuffisant }
 */
statistiqueRouter.get("/:section", authenticationJWT, getStatistiques);

export default statistiqueRouter;
