import { Router } from "express";
import { rechercheAdmin } from "../controllers/rechercheAdmin.controller.js";
import { authenticationJWT } from "../middlewares/auth.middleware.js";
import { rechercheGlobale } from "../controllers/recherche.controller.js";

/**
 * @swagger
 * tags:
 *   name: Recherche
 *   description: Recherche globale publique (blogs, événements, fichiers)
 */

const rechercheRouter = Router();

/**
 * @swagger
 * /api/recherche:
 *   get:
 *     summary: Recherche globale (blogs publiés, événements publiés, fichiers publics)
 *     tags: [Recherche]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Terme de recherche (min. 2 caractères)
 *     responses:
 *       200:
 *         description: Résultats groupés (blogs, evenements, fichiers)
 */
rechercheRouter.get("/", rechercheGlobale);

/**
 * @swagger
 * /api/recherche/admin:
 *   get:
 *     summary: Recherche dans toute l'administration, selon les droits du compte
 *     tags: [Recherche]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: query, name: q, schema: { type: string } }]
 *     responses:
 *       200: { description: "{ groupes: [{ libelle, icone, resultats }] }" }
 */
rechercheRouter.get("/admin", authenticationJWT, rechercheAdmin);

export default rechercheRouter;
