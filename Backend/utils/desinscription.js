import crypto from "node:crypto";
import { FRONT_URL, HOST_URL, JWT_SECRET } from "../config/env.js";

const signer = (idAbonne) =>
  crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`desinscription:${Number(idAbonne)}`)
    .digest("base64url");

/** Vrai si le jeton a bien été signé pour cet abonné. */
export const jetonValide = (idAbonne, jeton) => {
  const attendu = Buffer.from(signer(idAbonne));
  const recu = Buffer.from(String(jeton || ""));
  return attendu.length === recu.length && crypto.timingSafeEqual(attendu, recu);
};

/** Page du site où l'abonné confirme sa désinscription. */
export const lienDesinscription = (idAbonne) =>
  `${FRONT_URL}/unsubscribe/${idAbonne}?jeton=${signer(idAbonne)}`;

/** En-têtes du bouton « Se désabonner » de Gmail, Outlook et autres. */
export const entetesDesinscription = (idAbonne) => ({
  "List-Unsubscribe": `<${HOST_URL}/api/abonnes/desinscription/${idAbonne}?jeton=${signer(idAbonne)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

/**
 * Mention à ajouter au bas d'un email envoyé à un abonné. Sans identifiant
 * (email groupé), le lien mène à la page qui demande l'adresse.
 */
export const mentionDesinscription = (idAbonne) => `
  <p style="text-align:center;font-family:Arial,sans-serif;font-size:13px;color:#777777;">
    Vous recevez cet email car vous êtes abonné(e) à nos nouvelles.
    <a href="${idAbonne ? lienDesinscription(idAbonne) : `${FRONT_URL}/unsubscribe`}" style="color:#a42223;">Se désabonner</a>
  </p>`;
