import { Router } from "express";
import {
  apercu,
  createDossier,
  deplacer,
  dupliquer,
  envoyerFichiers,
  explorer,
  getArborescence,
  mettreCorbeille,
  restaurer,
  supprimerDefinitivement,
  updateDossier,
  updateElement,
} from "../controllers/disque.controller.js";
import {
  authenticationJWT,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";
import { uploadDisque } from "../middlewares/upload.middleware.js";

/**
 * @swagger
 * tags:
 *   name: Disque
 *   description: Gestionnaire de fichiers (dossiers, favoris, corbeille)
 */

const disqueRouter = Router();
disqueRouter.use(authenticationJWT, authorizeRoles("admin", "editeur"));

/**
 * @swagger
 * /api/disque:
 *   get:
 *     summary: Contenu d'un dossier ou d'une vue
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: vue, schema: { type: string, enum: [dossier, recents, favoris, publies, corbeille] } }
 *       - { in: query, name: dossier, schema: { type: integer } }
 *       - { in: query, name: q, schema: { type: string } }
 *       - { in: query, name: type, schema: { type: string, enum: [image, video, audio, pdf, document, archive] } }
 *       - { in: query, name: tri, schema: { type: string, enum: [nom, date, taille] } }
 *       - { in: query, name: page, schema: { type: integer } }
 *     responses:
 *       200: { description: "{ chemin, dossiers, fichiers, total, page, pages }" }
 */
disqueRouter.get("/", explorer);
disqueRouter.get("/arborescence", getArborescence);

/**
 * @swagger
 * /api/disque/dossiers:
 *   post:
 *     summary: Créer un dossier
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Dossier créé }
 *       409: { description: Nom déjà utilisé }
 * /api/disque/dossiers/{id}:
 *   patch:
 *     summary: Renommer un dossier ou changer sa couleur
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200: { description: Dossier modifié }
 */
disqueRouter.post("/dossiers", createDossier);
disqueRouter.patch("/dossiers/:id", updateDossier);

/**
 * @swagger
 * /api/disque/fichiers:
 *   post:
 *     summary: Envoyer des fichiers (100 Mo max, 50 par envoi)
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               idDossier: { type: integer }
 *               disque: { type: array, items: { type: string, format: binary } }
 *     responses:
 *       201: { description: Fichiers ajoutés }
 * /api/disque/fichiers/{id}:
 *   patch:
 *     summary: Renommer, mettre en favori, publier, lier à un événement
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses:
 *       200: { description: Fichier mis à jour }
 * /api/disque/fichiers/{id}/apercu/{index}:
 *   get:
 *     summary: Afficher un fichier dans le navigateur
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: path, name: index, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: Contenu du fichier }
 */
disqueRouter.post("/fichiers", uploadDisque, envoyerFichiers);
disqueRouter.patch("/fichiers/:id", updateElement);
disqueRouter.get("/fichiers/:id/apercu/:index", apercu);

/**
 * @swagger
 * /api/disque/deplacer:
 *   post:
 *     summary: Déplacer des éléments ({ dossiers, fichiers, destination })
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Éléments déplacés }
 * /api/disque/dupliquer:
 *   post:
 *     summary: Copier des fichiers
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Copie créée }
 * /api/disque/corbeille:
 *   post:
 *     summary: Placer des éléments dans la corbeille
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Placé dans la corbeille }
 * /api/disque/restaurer:
 *   post:
 *     summary: Restaurer des éléments de la corbeille
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Éléments restaurés }
 * /api/disque/supprimer:
 *   post:
 *     summary: Supprimer définitivement depuis la corbeille (admin)
 *     tags: [Disque]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Suppression définitive }
 */
disqueRouter.post("/deplacer", deplacer);
disqueRouter.post("/dupliquer", dupliquer);
disqueRouter.post("/corbeille", mettreCorbeille);
disqueRouter.post("/restaurer", restaurer);
disqueRouter.post("/supprimer", authorizeRoles("admin"), supprimerDefinitivement);

export default disqueRouter;
