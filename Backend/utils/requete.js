import geoip from "geoip-country";

/** Adresse IP du client, sans le préfixe IPv4 sur IPv6. */
export const adresseIp = (req) =>
  (req.ip || req.socket?.remoteAddress || "").replace(/^::ffff:/, "") || null;

const LOCALES = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd])/i;
export const estIpLocale = (ip) => !ip || LOCALES.test(ip);

/** Code pays ISO à deux lettres, déterminé sur le serveur. */
export const paysDe = (ip) => {
  if (estIpLocale(ip)) return null;
  try {
    return geoip.lookup(ip)?.country || null;
  } catch {
    return null;
  }
};

const premier = (ua, regles) => regles.find(([motif]) => motif.test(ua))?.[1];

/** Appareil, navigateur et système déduits de l'en-tête User-Agent. */
export const analyserAgent = (agent) => {
  const ua = String(agent || "");
  const robot = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|curl|wget|python-requests|lighthouse/i.test(ua);
  const appareil = robot
    ? "robot"
    : /ipad|tablet|android(?!.*mobile)/i.test(ua)
      ? "tablette"
      : /mobi|iphone|android/i.test(ua)
        ? "mobile"
        : "ordinateur";
  return {
    robot,
    appareil,
    navigateur:
      premier(ua, [
        [/edg(e|a|ios)?\//i, "Edge"],
        [/opr\/|opera/i, "Opera"],
        [/samsungbrowser/i, "Samsung Internet"],
        [/firefox|fxios/i, "Firefox"],
        [/chrome|crios/i, "Chrome"],
        [/safari/i, "Safari"],
      ]) || "Autre",
    systeme:
      premier(ua, [
        [/windows/i, "Windows"],
        [/iphone|ipad|ios/i, "iOS"],
        [/android/i, "Android"],
        [/mac os/i, "macOS"],
        [/linux/i, "Linux"],
      ]) || "Autre",
  };
};
