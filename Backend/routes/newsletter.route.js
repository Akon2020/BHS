import { Router } from "express";
import {
  createNewsletter,
  getAllNewsletters,
  updateNewsletter,
  sendNewsletter,
  getNewsletterProgress,
  getNewsletterStats,
  deleteNewsletter,
  getSingleNewsletter,
} from "../controllers/newsletter.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

/**
 * @swagger
 * tags:
 *   name: Newsletters
 *   description: API pour la gestion des newsletters
 */

const newsletterRouter = Router();

/**
 * @swagger
 * /api/newsletters:
 *   get:
 *     summary: Récupérer toutes les newsletters
 *     tags: [Newsletters]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: statut
 *         schema:
 *           type: string
 *           enum: [brouillon, programme, envoye]
 *     responses:
 *       200:
 *         description: Liste des newsletters
 */
newsletterRouter.get(
  "/",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  getAllNewsletters,
);

/**
 * @swagger
 * /api/newsletters/{id}:
 *   get:
 *     summary: Détails d'une newsletter
 *     tags: [Newsletters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détails de la newsletter
 *       404:
 *         description: Newsletter introuvable
 */
newsletterRouter.get(
  "/:id",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  getSingleNewsletter,
);

/**
 * @swagger
 * /api/newsletters/{id}/stats:
 *   get:
 *     summary: Statistiques d'envoi d'une newsletter
 *     tags: [Newsletters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Statistiques récupérées
 */
newsletterRouter.get(
  "/:id/stats",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  getNewsletterStats,
);

/**
 * @swagger
 * /api/newsletters:
 *   post:
 *     summary: Créer une nouvelle newsletter
 *     tags: [Newsletters]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - titreInterne
 *               - objetMail
 *               - contenu
 *             properties:
 *               titreInterne:
 *                 type: string
 *               objetMail:
 *                 type: string
 *               contenu:
 *                 type: string
 *               statut:
 *                 type: string
 *                 enum: [brouillon, programme]
 *               dateProgrammee:
 *                 type: string
 *                 format: date-time
 *                 description: Requise et à venir si le statut est programme. L'envoi part à cette heure.
 *     responses:
 *       201:
 *         description: Newsletter créée avec succès
 */
newsletterRouter.post(
  "/",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  createNewsletter,
);

/**
 * @swagger
 * /api/newsletters/{id}/send:
 *   post:
 *     summary: Envoyer une newsletter
 *     tags: [Newsletters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       202:
 *         description: Envoi démarré en arrière-plan
 *       409:
 *         description: Un envoi est déjà en cours
 */
newsletterRouter.post(
  "/:id/send",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  sendNewsletter,
);

/**
 * @swagger
 * /api/newsletters/{id}/progress:
 *   get:
 *     summary: Progression de l'envoi d'une newsletter
 *     tags: [Newsletters]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Progression (total, envoye, echec, attente, pourcentage, statut)
 */
newsletterRouter.get(
  "/:id/progress",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  getNewsletterProgress,
);

/**
 * @swagger
 * /api/newsletters/{id}:
 *   put:
 *     summary: Mettre à jour une newsletter
 *     tags: [Newsletters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titreInterne: { type: string }
 *               objetMail: { type: string }
 *               contenu: { type: string }
 *               statut: { type: string, enum: [brouillon, programme] }
 *               dateProgrammee: { type: string, format: date-time }
 *     responses:
 *       200:
 *         description: Newsletter mise à jour
 *       400:
 *         description: Date absente ou passée, ou newsletter déjà envoyée
 *       409:
 *         description: Envoi en cours
 */
newsletterRouter.put(
  "/:id",
  authenticationJWT,
  authorizeRoles("admin", "editeur", "membre"),
  updateNewsletter,
);

/**
 * @swagger
 * /api/newsletters/{id}:
 *   delete:
 *     summary: Supprimer une newsletter
 *     tags: [Newsletters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Newsletter supprimée
 */
newsletterRouter.delete(
  "/:id",
  authenticationJWT,
  authorizeRoles("admin", "editeur"),
  deleteNewsletter,
);

export default newsletterRouter;
