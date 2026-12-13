/** Choices of the profile and search screens (M2). Codes are stored, labels shown. */

export const PROFILE_CONTRACTS = [
  "CDI",
  "CDD",
  "Stage",
  "Freelance",
  "Intérim",
] as const;
export type ProfileContract = (typeof PROFILE_CONTRACTS)[number];

export const MOBILITY = {
  commune: "Ma commune",
  abidjan: "Tout Abidjan",
  cote_ivoire: "Toute la Côte d’Ivoire",
  etranger: "Prêt(e) à partir à l’étranger",
} as const;
export type Mobility = keyof typeof MOBILITY;

export const AVAILABILITY = {
  immediate: "Tout de suite",
  one_month: "Dans un mois",
  date: "À partir d’une date",
} as const;
export type Availability = keyof typeof AVAILABILITY;

export const EDUCATION = {
  aucun: "Sans diplôme",
  bepc: "BEPC",
  bac: "BAC",
  bac2: "BTS, DUT (BAC+2)",
  bac3: "Licence (BAC+3)",
  bac5: "Master, ingénieur (BAC+5)",
  doctorat: "Doctorat",
} as const;
export type Education = keyof typeof EDUCATION;

export const MAX_TARGET_ROLES = 3;

/** Job titles suggested while typing (the user can write any other). */
export const ROLE_SUGGESTIONS = [
  "Agent commercial",
  "Assistant(e) administratif(ve)",
  "Assistant(e) de direction",
  "Caissier(ère)",
  "Chargé(e) de clientèle",
  "Chargé(e) de communication",
  "Chargé(e) de recrutement",
  "Chauffeur-livreur",
  "Chef de chantier",
  "Chef de projet",
  "Commercial terrain",
  "Community manager",
  "Comptable",
  "Conseiller(ère) clientèle",
  "Contrôleur de gestion",
  "Développeur web",
  "Électricien",
  "Enseignant(e)",
  "Gestionnaire de stock",
  "Gestionnaire logistique",
  "Graphiste",
  "Infirmier(ère)",
  "Juriste",
  "Magasinier",
  "Mécanicien",
  "Responsable des ressources humaines",
  "Secrétaire",
  "Serveur(se)",
  "Technicien de maintenance",
  "Téléconseiller(ère)",
] as const;

export const isMobility = (v: unknown): v is Mobility =>
  typeof v === "string" && v in MOBILITY;

/** Small profile photo, resized in the browser before upload (see AvatarPicker). */
export const MAX_AVATAR_BYTES = 900 * 1024;

export const mobilityLabel = (v: string | null): string | null =>
  isMobility(v) ? MOBILITY[v] : null;
