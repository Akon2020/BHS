const noms = new Intl.DisplayNames(["fr"], { type: "region" });

/** Nom français d'un pays à partir de son code à deux lettres. */
export const nomPays = (code?: string | null): string => {
  if (!code) return "Pays inconnu";
  try {
    return noms.of(code) || code;
  } catch {
    return code;
  }
};

// Codes ISO 3166-1 : le navigateur sait les nommer, pas les énumérer.
const CODES =
  "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KP KR KW KZ LA LB LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PS PT PY QA RO RS RU RW SA SC SD SE SG SI SK SL SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TR TT TW TZ UA UG US UY UZ VE VN YE ZA ZM ZW";

export const PAYS = CODES.split(" ")
  .map((code) => ({ code, nom: nomPays(code) }))
  .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
