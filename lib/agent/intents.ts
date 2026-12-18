import { normalize as fold } from "@/lib/cv/parse-text";
import { CONTRACT_TYPES } from "@/lib/jobs/types";

/** What the user asks for, recognised without AI (rule-based fallback). */
export type Intent =
  | "simulate"
  | "stop"
  | "dress"
  | "salary"
  | "interview"
  | "followed_up"
  | "follow_up"
  | "letter"
  | "scam"
  | "cv"
  | "search"
  | "thanks"
  | "help";

const RULES: Array<[Intent, RegExp]> = [
  ["stop", /\b(stop|arrete|on arrete|fin de la simulation|terminer)\b/],
  ["simulate", /simul|on s'?entraine|joue le recruteur|oui,? on y va/],
  ["dress", /tenue|habill|m'?habiller|vetement/],
  [
    "salary",
    /salaire|pretention|remunerat|combien (je|demander)|paye[rs]? combien/,
  ],
  ["followed_up", /j'?ai (deja )?relance|c'?est fait.*relance|relance envoyee/],
  ["follow_up", /relanc/],
  [
    "interview",
    /entretien|interview|recruteur va me|questions? (du|de) recruteur/,
  ],
  ["scam", /arnaque|frais de dossier|payer pour|demande de l'?argent|suspect/],
  ["letter", /lettre|motivation|message (pour|au) recruteur|candidature/],
  ["cv", /\bcv\b|curriculum/],
  [
    "search",
    /offre|emploi|poste|boulot|travail|job|cherche|trouve|recrut|stage|cdi|cdd/,
  ],
  ["thanks", /^(merci|super|top|ok|d'?accord|parfait|cool)\b/],
  [
    "help",
    /^(bonjour|bonsoir|salut|hello|coucou|aide|help|que (peux|sais)-tu)/,
  ],
];

export function detectIntent(message: string): Intent | null {
  const text = fold(message).replace(/[’]/g, "'");
  for (const [intent, re] of RULES) if (re.test(text)) return intent;
  return null;
}

const CITIES = [
  "Abidjan",
  "Cocody",
  "Plateau",
  "Yopougon",
  "Marcory",
  "Treichville",
  "Koumassi",
  "Abobo",
  "Adjamé",
  "Port-Bouët",
  "Bingerville",
  "Bouaké",
  "Yamoussoukro",
  "San-Pédro",
  "Korhogo",
  "Daloa",
  "Man",
  "Gagnoa",
  "Divo",
  "Abengourou",
  "Grand-Bassam",
];

const STOP_WORDS = new Set(
  (
    "je tu il on nous vous me te moi un une des de du la le les l d a au aux en et ou pour sur dans avec " +
    "trouve trouver cherche chercher recherche veux voudrais aimerais peux peut-tu montre donne moi stp svp " +
    "offre offres emploi emplois poste postes job jobs boulot travail travailler recrutement recrute " +
    "qui quelles quels quel quelle des bons bonnes nouvelles nouveaux pour-moi radar merci bonjour"
  ).split(" "),
);

/** Turns "Trouve-moi un CDI de comptable à Cocody" into search filters. */
export function searchFilters(message: string): {
  q?: string;
  ville?: string;
  contrat?: string;
} {
  const text = fold(message).replace(/[’']/g, " ");
  const city = CITIES.find((c) => new RegExp(`\\b${fold(c)}\\b`).test(text));
  const contract = CONTRACT_TYPES.find((c) =>
    new RegExp(`\\b${fold(c)}\\b`).test(text),
  );
  const skip = new Set([
    ...(city ? [fold(city)] : []),
    ...(contract ? [fold(contract)] : []),
  ]);
  const words = text
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !skip.has(w));
  return {
    ...(words.length ? { q: words.slice(0, 4).join(" ") } : {}),
    ...(city ? { ville: city } : {}),
    ...(contract ? { contrat: contract } : {}),
  };
}
