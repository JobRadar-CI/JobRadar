export const BUILDER_TABS = ["contenu", "modele", "style", "apercu"] as const;
export type BuilderTab = (typeof BUILDER_TABS)[number];

export const TAB_LABELS: Record<BuilderTab, string> = {
  modele: "Modèle",
  style: "Style",
  contenu: "Contenu",
  apercu: "Aperçu",
};
