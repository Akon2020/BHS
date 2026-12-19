import cron from "node-cron";
import { verifierAnniversaires } from "../controllers/anniversaire.controller.js";
import { verifierRappelsTaches } from "../controllers/tache.controller.js";
import { completerIntentions } from "../services/anniversaire.service.js";
import { purgerHistorique } from "../services/supervision.service.js";

// Démarre les tâches planifiées (rappels/alertes).
export const startScheduler = () => {
  // Chaque jour à 07:00 (fuseau Africa/Lubumbashi) : vérification des anniversaires.
  cron.schedule(
    "0 7 * * *",
    async () => {
      try {
        const resume = await verifierAnniversaires();
        console.log("Vérification anniversaires :", resume);
      } catch (e) {
        console.error("Erreur planificateur anniversaires :", e.message);
      }
    },
    { timezone: "Africa/Lubumbashi" },
  );

  // Chaque jour à 07:30 (Africa/Lubumbashi) : rappels des tâches à échéance.
  cron.schedule(
    "30 7 * * *",
    async () => {
      try {
        const resume = await verifierRappelsTaches();
        console.log("Rappels tâches :", resume);
      } catch (e) {
        console.error("Erreur planificateur tâches :", e.message);
      }
    },
    { timezone: "Africa/Lubumbashi" },
  );

  // Chaque nuit à 03:00 : purge des données au-delà de la durée de conservation.
  cron.schedule(
    "0 3 * * *",
    () =>
      purgerHistorique().catch((e) =>
        console.error("Erreur purge de l'historique :", e.message),
      ),
    { timezone: "Africa/Lubumbashi" },
  );

  // Au démarrage : intentions de prière des anniversaires déjà enregistrés.
  completerIntentions().catch((e) =>
    console.error("Erreur intentions d'anniversaire :", e.message),
  );

  console.log(
    "Planificateur démarré (anniversaires 07:00 · tâches 07:30 · Africa/Lubumbashi)",
  );
};
