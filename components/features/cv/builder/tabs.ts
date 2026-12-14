export const BUILDER_TABS = ["modele", "style", "contenu", "apercu"] as const;
export type BuilderTab = (typeof BUILDER_TABS)[number];

export const TAB_LABELS: Record<BuilderTab, string> = {
  modele: "Modèle",
  style: "Style",
  contenu: "Sections",
  apercu: "Aperçu",
};
