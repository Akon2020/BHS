import nodemailer from "nodemailer";
import {
  configurationEmail,
  surChangement,
} from "../services/parametres.service.js";

let transport = null;

const creerTransport = () => {
  const c = configurationEmail();
  const port = Number(c.port) || 465;
  return nodemailer.createTransport({
    host: c.hote,
    port,
    secure: port === 465,
    auth: { user: c.utilisateur, pass: c.motDePasse },
    tls: { rejectUnauthorized: false },
  });
};

// Un changement de réglage recrée la connexion au prochain envoi.
surChangement(() => {
  transport = null;
});

/**
 * Même interface que Nodemailer. L'expéditeur défini dans les paramètres
 * remplace celui des appels historiques.
 */
const transporter = {
  sendMail(options, rappel) {
    const c = configurationEmail();
    transport ??= creerTransport();
    const from = c.expediteurEmail
      ? `"${String(c.expediteurNom || "").replace(/"/g, "")}" <${c.expediteurEmail}>`
      : options.from;
    return transport.sendMail({ ...options, from }, rappel);
  },
  verify() {
    transport ??= creerTransport();
    return transport.verify();
  },
};

export default transporter;
