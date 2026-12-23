/** Line pictograms (24×24, stroked) drawn by the CV templates. */
export const ICONS: Record<string, string> = {
  pin: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 7l-10 6L2 7",
  contact:
    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  profil:
    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  experience:
    "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2",
  formation: "M22 10L12 5 2 10l10 5 10-5z M6 12v5c3 3 9 3 12 0v-5",
  competences: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  langues:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2c3 3 4 6 4 10s-1 7-4 10c-3-3-4-6-4-10s1-7 4-10z",
  certifications:
    "M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M8.2 14l-1.2 8 5-3 5 3-1.2-8",
  libre: "M5 12h14 M12 5v14",
};

/** 1 to 5 from the words the person wrote next to a language; null when unsaid. */
export function languageLevel(entry: string): number | null {
  const text = entry.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (/\b(maternelle|natif|native|bilingue|c2)\b/.test(text)) return 5;
  if (/\b(courant|couramment|avance|c1)\b/.test(text)) return 4;
  if (/\b(intermediaire|professionnel|bon niveau|b1|b2)\b/.test(text)) return 3;
  if (/\b(notions|debutant|scolaire|elementaire|a1|a2)\b/.test(text)) return 2;
  return null;
}
