import {
  cleanText,
  cleanTitle,
  cleanUrl,
  normalizeCity,
  normalizeContract,
  offerDates,
  parseSalaryFcfa,
} from "@/lib/jobs/normalize";
import type { JobSourceAdapter, NormalizedJob } from "@/lib/jobs/types";

/**
 * Test fixture only (never shipped): fictional offers from invented companies (CLAUDE.md §0 and §16), shaped
 * like a typical job API. It lets the whole pipeline run with no external service.
 * The same day always yields the same offers, so repeated runs exercise deduplication.
 */
export type DemoRawJob = {
  id: string;
  title: string;
  company: string | null;
  location: string;
  contract: string | null;
  salary: string | null;
  description: string;
  url: string | null;
  posted: string;
  expires: string | null;
};

type Template = Omit<DemoRawJob, "id" | "posted" | "expires" | "url"> & {
  noUrl?: boolean;
};

const TEMPLATES: Template[] = [
  {
    title: "Responsable entrepôt (H/F)",
    company: "Lagune Logistique",
    location: "Yopougon, Abidjan",
    contract: "CDI",
    salary: "450 000 - 600 000 FCFA",
    description:
      "Tu gères les flux entrants et sortants d’un entrepôt de 4 000 m² et encadres une équipe de 15 personnes.\nProfil : Bac+3 en logistique, 5 ans d’expérience minimum, maîtrise de SAP et d’Excel.",
  },
  {
    title: "Gestionnaire des stocks",
    company: "Savane Distribution",
    location: "Zone 4, Marcory",
    contract: "CDD 12 mois",
    salary: null,
    description:
      "Suivi des inventaires, saisie des mouvements de stock et préparation des commandes des points de vente.\nBTS logistique ou équivalent, 2 ans d’expérience. Excel indispensable.",
  },
  {
    title: "COMMERCIAL TERRAIN",
    company: "Ébène Telecom",
    location: "Bouaké",
    contract: "CDI",
    salary: "200 000 FCFA + commissions",
    description:
      "Prospection des commerçants, vente des forfaits et suivi du portefeuille clients sur la zone Centre.\nDébutant accepté, permis A apprécié. Sens de la négociation.",
  },
  {
    title: "Comptable confirmé",
    company: "Banque Akwaba",
    location: "Plateau, Abidjan",
    contract: "CDI",
    salary: "entre 500.000 et 700.000 FCFA",
    description:
      "Tenue de la comptabilité générale, déclarations fiscales et rapprochements bancaires selon le SYSCOHADA.\nBac+4 en comptabilité, 5 ans d’expérience, maîtrise de Sage.",
  },
  {
    title: "Assistant(e) administratif",
    company: "Assurances Kénédougou",
    location: "Korhogo",
    contract: "CDD",
    salary: "180 000 FCFA",
    description:
      "Accueil, gestion du courrier, classement et suivi des dossiers clients.\nBac+2, 1 an d’expérience. Word, Excel, bonne expression écrite.",
  },
  {
    title: "Développeur web full stack",
    company: "Atelier Numérique Akwaba",
    location: "Cocody Riviera",
    contract: "CDI",
    salary: "600k - 900k FCFA",
    description:
      "Développement d’applications web (React, Node.js) pour nos clients du secteur bancaire, en équipe agile.\n3 ans d’expérience, Git, SQL. Télétravail partiel possible.",
  },
  {
    title: "Infirmier diplômé d’État",
    company: "Clinique Les Palmiers",
    location: "San-Pédro",
    contract: "CDI",
    salary: null,
    description:
      "Soins aux patients hospitalisés, gardes de nuit par roulement, tenue des dossiers de soins.\nDiplôme d’État exigé, débutant accepté.",
  },
  {
    title: "Enseignant de mathématiques",
    company: "Groupe Scolaire Lumière",
    location: "Yamoussoukro",
    contract: "CDD",
    salary: "250 000 FCFA",
    description:
      "Cours de mathématiques du collège au lycée, préparation au BEPC et au BAC.\nLicence en mathématiques, 2 ans d’expérience d’enseignement.",
  },
  {
    title: "Stagiaire marketing digital",
    company: "Agro Comoé",
    location: "Abidjan",
    contract: "Stage 6 mois",
    salary: "100 000 FCFA",
    description:
      "Animation des réseaux sociaux, création de visuels et suivi des campagnes publicitaires.\nÉtudiant(e) en communication ou marketing, Canva, sens créatif.",
  },
  {
    title: "Chef de chantier BTP",
    company: "BTP Lagunaire",
    location: "Grand-Bassam",
    contract: "Freelance / mission",
    salary: "800 000 FCFA",
    description:
      "Supervision des équipes et du planning sur un chantier de logements, contrôle qualité et sécurité.\nBTS génie civil, 7 ans d’expérience en chantier.",
  },
  {
    title: "Chauffeur livreur",
    company: "Savane Distribution",
    location: "Daloa",
    contract: "CDD",
    salary: "150 000 FCFA",
    description:
      "Livraison des commandes aux boutiques de la région, contrôle des bons de livraison.\nPermis C exigé, 2 ans d’expérience.",
  },
  {
    title: "Serveur / serveuse",
    company: "Résidence Baobab",
    location: "Assinie",
    contract: "Intérim",
    salary: null,
    description:
      "Service en salle et au bar pour un hôtel de bord de mer, week-ends et jours fériés.\nDébutant accepté, bonne présentation, anglais apprécié.",
  },
  {
    title: "Chargé(e) de recrutement",
    company: "Cabinet Talents d’Éburnie",
    location: "Deux-Plateaux, Cocody",
    contract: "CDI",
    salary: "400 000 FCFA",
    description:
      "Tri des candidatures, entretiens, suivi des intégrations pour nos entreprises clientes.\nBac+3 en ressources humaines, 3 ans d’expérience.",
  },
  {
    title: "Technicien de maintenance industrielle",
    company: "Cacao Ouest Export",
    location: "Soubré",
    contract: "CDI",
    salary: "350 000 FCFA",
    description:
      "Maintenance préventive et curative des lignes de transformation du cacao.\nBTS électrotechnique, 3 ans d’expérience, habilitation électrique.",
  },
  {
    title: "Pharmacien assistant",
    company: "Pharma Sassandra",
    location: "Gagnoa",
    contract: "CDI",
    salary: null,
    description:
      "Délivrance des ordonnances, conseil aux clients et gestion des commandes de médicaments.\nDiplôme de pharmacie, 1 an d’expérience.",
  },
  // Suspicious offers, as seen on social networks: the pipeline must flag them.
  {
    title: "URGENT recrutement agents logistique",
    company: null,
    location: "Abidjan",
    contract: null,
    salary: "350 000 FCFA par semaine",
    description:
      "Pas besoin d’expérience ! Frais de dossier de 10 000 FCFA à payer avant l’entretien. Contactez-nous uniquement sur WhatsApp au 07 00 00 00 00.",
    noUrl: true,
  },
  {
    title: "Hôtesse d’accueil, gagnez 1 million par mois",
    company: null,
    location: "Cocody",
    contract: "CDI",
    salary: "1 000 000 FCFA",
    description:
      "Revenus garantis sans diplôme. Envoyez 5 000 F par Mobile Money pour réserver votre place. Appelez le 05 00 00 00 00.",
    noUrl: true,
  },
];

const DAY = 86_400_000;

/** Companies open the same job in several places: more variety for matching tests. */
const LOCATIONS = [
  "Cocody, Abidjan",
  "Plateau, Abidjan",
  "Yopougon, Abidjan",
  "Marcory, Abidjan",
  "Treichville, Abidjan",
  "Abobo, Abidjan",
  "Koumassi, Abidjan",
  "Bouaké",
  "Yamoussoukro",
  "San-Pédro",
  "Daloa",
  "Korhogo",
  "Man",
  "Abengourou",
];

/** Small deterministic PRNG (mulberry32) so a given day always gives the same offers. */
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Fictional offers published on a given UTC day. */
export function demoJobsForDay(day: number): DemoRawJob[] {
  const random = prng(day);
  const count = 5 + Math.floor(random() * 5);
  const jobs: DemoRawJob[] = [];
  for (let i = 0; i < count; i++) {
    const template = TEMPLATES[Math.floor(random() * TEMPLATES.length)]!;
    const posted = new Date(day * DAY + Math.floor(random() * DAY));
    const { noUrl, ...fields } = template;
    const id = `demo-${day}-${i}`;
    const elsewhere = !noUrl && random() < 0.6;
    jobs.push({
      ...fields,
      location: elsewhere
        ? LOCATIONS[Math.floor(random() * LOCATIONS.length)]!
        : fields.location,
      id,
      posted: posted.toISOString(),
      expires: new Date(posted.getTime() + 30 * DAY).toISOString(),
      url: noUrl ? null : `https://jobs.example.com/demo/${id}`,
    });
  }
  return jobs;
}

export const demoSource: JobSourceAdapter<DemoRawJob> = {
  name: "demo",
  kind: "api",
  maxPages: 1,
  async fetchJobs({ country, since }) {
    if (country !== "CI") return [];
    const now = Date.now();
    const jobs: DemoRawJob[] = [];
    for (
      let day = Math.floor(since.getTime() / DAY);
      day <= Math.floor(now / DAY);
      day++
    ) {
      jobs.push(
        ...demoJobsForDay(day).filter(
          (job) =>
            Date.parse(job.posted) >= since.getTime() &&
            Date.parse(job.posted) <= now,
        ),
      );
    }
    return jobs;
  },
  normalize(raw, now): NormalizedJob | null {
    const title = cleanTitle(raw.title);
    if (!title) return null;
    const salary = parseSalaryFcfa(raw.salary);
    return {
      externalId: raw.id,
      title,
      company: cleanText(raw.company, 200),
      city: normalizeCity(raw.location),
      country: "CI",
      contractType: normalizeContract(raw.contract),
      salaryMin: salary.min,
      salaryMax: salary.max,
      currency: "XOF",
      description: cleanText(raw.description),
      skills: [],
      applyUrl: cleanUrl(raw.url),
      ...offerDates(raw.posted, raw.expires, now),
    };
  },
};
