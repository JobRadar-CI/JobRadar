import type { SupabaseClient } from "@supabase/supabase-js";
import type { CvProfile } from "@/lib/cv/schema";
import { toJson } from "@/lib/cv/store";
import type { Database } from "@/lib/supabase/database.types";
import { demoRecruiterAccount } from "./config";

type Db = SupabaseClient<Database>;

export type RecruiterDemoResult =
  | { ok: true; mode: "password" | "full"; candidates?: number }
  | { ok: false; error: string };

/**
 * Fictional recruiter demo. Every name, company and contact is invented (domains
 * exemple.ci and jobradar-demo.test). The company is flagged is_demo: the database
 * hides it and its offers from every real user (migration m5_recruiter_demo).
 */
const COMPANY = {
  name: "Lagune Distribution (démo)",
  slug: "lagune-distribution-demo",
  sector: "Commerce et distribution",
  size: "11-50",
  city: "Abidjan",
  website: null,
  description:
    "Entreprise fictive de démonstration : distribution de produits de grande consommation dans le Grand Abidjan.",
  benefits:
    "Transport pris en charge, prime de fin d’année, formation à l’embauche.",
};

const JOBS = [
  {
    key: "magasinier",
    title: "Magasinier cariste",
    city: "Abidjan · Yopougon",
    contract_type: "CDI",
    work_mode: "on_site",
    salary_min: 150_000,
    salary_max: 200_000,
    description:
      "Rejoins notre entrepôt de Yopougon : réception des marchandises, rangement, préparation des commandes et inventaires, au sein d’une équipe de huit personnes.",
    missions:
      "Réceptionner et contrôler les livraisons\nPréparer les commandes des magasins\nParticiper aux inventaires mensuels",
    requirements:
      "Une première expérience en entrepôt. Le permis cariste est un plus.",
    skills: [
      "Gestion des stocks",
      "Inventaire",
      "Cariste",
      "Préparation de commandes",
    ],
    questions: [
      "Quand peux-tu commencer ?",
      "As-tu un CACES ou un permis cariste ?",
    ],
  },
  {
    key: "comptable",
    title: "Comptable junior",
    city: "Abidjan · Plateau",
    contract_type: "CDD",
    work_mode: "hybrid",
    salary_min: 250_000,
    salary_max: 320_000,
    description:
      "Au sein de la direction financière, tu participes à la tenue des comptes, au rapprochement bancaire et à la préparation des déclarations fiscales mensuelles.",
    missions:
      "Saisir et contrôler les écritures\nRapprochements bancaires\nPréparer les déclarations",
    requirements:
      "BTS ou licence en comptabilité, maîtrise de Sage ou d’Excel.",
    skills: ["Comptabilité", "Sage", "Excel", "Fiscalité"],
    questions: ["Quel logiciel comptable maîtrises-tu ?"],
  },
] as const;

type Stage = "new" | "shortlisted" | "interview" | "rejected";

type FakeCandidate = {
  key: string;
  job: (typeof JOBS)[number]["key"];
  name: string;
  city: string;
  headline: string;
  years: number;
  similarity: number;
  stage: Stage;
  seen: boolean;
  answers: string[];
  skills: string[];
  experience: {
    title: string;
    company: string;
    start: string;
    bullets: string[];
  };
  degree: string;
};

const CANDIDATES: FakeCandidate[] = [
  {
    key: "1",
    job: "magasinier",
    name: "Koffi Yao (démo)",
    city: "Abidjan · Yopougon",
    headline: "Magasinier cariste",
    years: 4,
    similarity: 0.86,
    stage: "new",
    seen: false,
    answers: [
      "Dès le 1er du mois prochain.",
      "Oui, permis cariste obtenu en 2022.",
    ],
    skills: [
      "Gestion des stocks",
      "Cariste",
      "Inventaire",
      "Préparation de commandes",
    ],
    experience: {
      title: "Magasinier cariste",
      company: "Entrepôt fictif Exemple",
      start: "2021-02",
      bullets: [
        "Préparation de 120 commandes par jour en moyenne",
        "Conduite de chariot élévateur en sécurité",
      ],
    },
    degree: "BEPC",
  },
  {
    key: "2",
    job: "magasinier",
    name: "Awa Diallo (démo)",
    city: "Abidjan · Abobo",
    headline: "Gestionnaire de stock",
    years: 6,
    similarity: 0.8,
    stage: "interview",
    seen: true,
    answers: ["Disponible sous deux semaines.", "Non, mais prête à le passer."],
    skills: ["Gestion des stocks", "Inventaire", "Excel"],
    experience: {
      title: "Gestionnaire de stock",
      company: "Supermarché fictif Exemple",
      start: "2019-05",
      bullets: [
        "Réduction des écarts d’inventaire de 3 % à moins de 1 %",
        "Encadrement de deux magasiniers",
      ],
    },
    degree: "BTS Logistique",
  },
  {
    key: "3",
    job: "magasinier",
    name: "Ibrahim Koné (démo)",
    city: "Bouaké",
    headline: "Préparateur de commandes",
    years: 2,
    similarity: 0.64,
    stage: "shortlisted",
    seen: true,
    answers: ["Immédiatement.", "Non."],
    skills: ["Préparation de commandes", "Manutention"],
    experience: {
      title: "Préparateur de commandes",
      company: "Grossiste fictif Exemple",
      start: "2023-01",
      bullets: [
        "Préparation et emballage des commandes",
        "Chargement des camions",
      ],
    },
    degree: "CAP Logistique",
  },
  {
    key: "4",
    job: "magasinier",
    name: "Mariame Ouattara (démo)",
    city: "San-Pédro",
    headline: "Agent commercial",
    years: 1,
    similarity: 0.42,
    stage: "rejected",
    seen: true,
    answers: ["Dans un mois.", "Non."],
    skills: ["Vente", "Relation client"],
    experience: {
      title: "Agent commercial",
      company: "Boutique fictive Exemple",
      start: "2024-03",
      bullets: ["Accueil et conseil des clients"],
    },
    degree: "Baccalauréat",
  },
  {
    key: "5",
    job: "comptable",
    name: "Esther N’Guessan (démo)",
    city: "Abidjan · Cocody",
    headline: "Assistante comptable",
    years: 2,
    similarity: 0.78,
    stage: "new",
    seen: false,
    answers: ["Sage 100 et Excel au quotidien."],
    skills: ["Comptabilité", "Sage", "Excel"],
    experience: {
      title: "Assistante comptable",
      company: "Cabinet fictif Exemple",
      start: "2023-09",
      bullets: [
        "Saisie de 400 écritures par mois",
        "Préparation des rapprochements bancaires",
      ],
    },
    degree: "Licence Comptabilité",
  },
];

const candidateEmail = (key: string) =>
  `candidat-demo-${key}@jobradar-demo.test`;

function cvOf(c: FakeCandidate): CvProfile {
  return {
    identity: {
      fullName: c.name,
      email: candidateEmail(c.key),
      phone: null,
      city: c.city,
    },
    headline: c.headline,
    summary: `${c.headline} avec ${c.years} an${c.years > 1 ? "s" : ""} d’expérience (profil fictif de démonstration).`,
    experiences: [
      {
        title: c.experience.title,
        company: c.experience.company,
        city: c.city,
        start: c.experience.start,
        end: null,
        current: true,
        bullets: c.experience.bullets,
      },
    ],
    education: [
      { degree: c.degree, school: "École fictive Exemple", year: "2018" },
    ],
    skills: c.skills,
    languages: ["Français"],
    certifications: [],
  };
}

async function userIdFor(
  db: Db,
  email: string,
  password: string,
  fullName: string,
) {
  const created = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (created.data.user) return created.data.user.id;
  for (let page = 1; page <= 20; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 100 });
    const found = data?.users.find((u) => u.email === email);
    if (found) return found.id;
    if (!data || data.users.length < 100) break;
  }
  throw new Error(`demo user unavailable: ${created.error?.code ?? "unknown"}`);
}

function check(error: { code?: string } | null, what: string) {
  if (error) throw new Error(`${what} failed: ${error.code ?? "unknown"}`);
}

/** Scheduled task only (service role). "password" re-sets the password; "full" rebuilds. */
export async function resetRecruiterDemo(
  db: Db,
  mode: "password" | "full",
  env: Record<string, string | undefined> = process.env,
  now = new Date(),
): Promise<RecruiterDemoResult> {
  const account = demoRecruiterAccount(env);
  if (!account) return { ok: false, error: "demo account not configured" };
  try {
    const ownerId = await userIdFor(
      db,
      account.email,
      account.password,
      "Mariam Bamba (démo)",
    );
    const { error: pwError } = await db.auth.admin.updateUserById(ownerId, {
      password: account.password,
      email: account.email,
      email_confirm: true,
    });
    check(pwError, "password reset");
    check(
      (
        await db
          .from("profiles")
          .update({
            role: "recruiter",
            full_name: "Mariam Bamba (démo)",
            phone: null,
          })
          .eq("user_id", ownerId)
      ).error,
      "demo recruiter profile",
    );

    let { data: company } = await db
      .from("companies")
      .select("id")
      .eq("is_demo", true)
      .maybeSingle();
    if (!company) {
      const inserted = await db
        .from("companies")
        .insert({
          ...COMPANY,
          status: "verified",
          verified_at: now.toISOString(),
          is_demo: true,
        })
        .select("id")
        .single();
      check(inserted.error, "demo company");
      company = inserted.data;
    }
    const companyId = company!.id;
    // Only the demo recruiter belongs to the demo company.
    await db.from("company_invitations").delete().eq("company_id", companyId);
    await db
      .from("company_members")
      .delete()
      .eq("company_id", companyId)
      .neq("user_id", ownerId);
    const { data: member } = await db
      .from("company_members")
      .select("id")
      .eq("user_id", ownerId)
      .maybeSingle();
    if (!member) {
      check(
        (
          await db.from("company_members").insert({
            company_id: companyId,
            user_id: ownerId,
            role: "owner",
            job_title: "Responsable RH",
          })
        ).error,
        "demo membership",
      );
    }
    if (mode === "password") return { ok: true, mode };

    // Fresh content: the company text, offers (with applications and messages).
    await db
      .from("companies")
      .update({ description: COMPANY.description, benefits: COMPANY.benefits })
      .eq("id", companyId);
    check(
      (await db.from("jobs").delete().eq("company_id", companyId)).error,
      "clear demo offers",
    );
    const { data: source } = await db
      .from("job_sources")
      .select("id")
      .eq("kind", "recruiter")
      .limit(1)
      .single();
    if (!source) throw new Error("recruiter source missing");

    const jobIds = new Map<string, string>();
    for (const job of JOBS) {
      const { key, questions, ...fields } = job;
      const inserted = await db
        .from("jobs")
        .insert({
          ...fields,
          skills: [...fields.skills],
          questions: [...questions],
          source_id: source.id,
          external_id: "pending",
          company_id: companyId,
          apply_mode: "jobradar",
        })
        .select("id")
        .single();
      check(inserted.error, "demo offer");
      const published = new Date(now.getTime() - 4 * 86_400_000).toISOString();
      check(
        (
          await db
            .from("jobs")
            .update({
              status: "published",
              published_at: published,
              expires_at: new Date(
                now.getTime() + 26 * 86_400_000,
              ).toISOString(),
              trust_score: 90,
              views_count: key === "magasinier" ? 87 : 34,
            })
            .eq("id", inserted.data!.id)
        ).error,
        "publish demo offer",
      );
      jobIds.set(key, inserted.data!.id);
    }

    let count = 0;
    for (const [i, c] of CANDIDATES.entries()) {
      const userId = await userIdFor(
        db,
        candidateEmail(c.key),
        crypto.randomUUID() + crypto.randomUUID(),
        c.name,
      );
      await db
        .from("profiles")
        .update({
          full_name: c.name,
          city: c.city,
          target_role: c.headline,
          target_roles: [c.headline],
          contract_types: ["CDI", "CDD"],
          years_experience: c.years,
          mobility: "abidjan",
        })
        .eq("user_id", userId);
      await db.from("applications").delete().eq("user_id", userId);
      await db.from("cv_documents").delete().eq("user_id", userId);

      const cv = cvOf(c);
      const jobId = jobIds.get(c.job)!;
      const { data: doc, error: cvError } = await db
        .from("cv_documents")
        .insert({
          user_id: userId,
          kind: "improved",
          structured: toJson(cv),
          score: 78,
        })
        .select("id")
        .single();
      check(cvError, "demo candidate CV");
      const sharedAt = new Date(
        now.getTime() - (i + 1) * 20 * 3_600_000,
      ).toISOString();
      const interviewAt =
        c.stage === "interview"
          ? new Date(
              Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate() + 3,
                10,
              ),
            ).toISOString()
          : null;
      const interviewPlace = interviewAt
        ? "Yopougon, entrepôt Lagune, porte 2"
        : null;
      const letter = `Madame, Monsieur,\n\nJe vous propose ma candidature au poste de ${
        JOBS.find((j) => j.key === c.job)!.title
      }. ${cv.summary}\n\nCordialement,\n${c.name}`;
      const { data: app, error: appError } = await db
        .from("applications")
        .insert({
          user_id: userId,
          job_id: jobId,
          status:
            c.stage === "interview"
              ? "interview"
              : c.stage === "rejected"
                ? "rejected"
                : "sent",
          channel: "jobradar",
          recruiter_stage: c.stage,
          recruiter_seen_at: c.seen ? sharedAt : null,
          interview_at: interviewAt,
          interview_place: interviewPlace,
          shared_at: sharedAt,
          sent_at: sharedAt,
          cover_letter: letter,
        })
        .select("id")
        .single();
      check(appError, "demo application");
      const job = JOBS.find((j) => j.key === c.job)!;
      const { data: inbound, error: inboundError } = await db
        .from("inbound_applications")
        .insert({
          application_id: app!.id,
          job_id: jobId,
          company_id: companyId,
          candidate_id: userId,
          status: c.stage,
          candidate_name: c.name,
          candidate_email: candidateEmail(c.key),
          candidate_city: c.city,
          cv: toJson(cv),
          cv_document_id: doc!.id,
          match_profile: {
            city: c.city,
            mobility: "abidjan",
            targetRole: c.headline,
            targetRoles: [c.headline],
            contracts: ["CDI", "CDD"],
            yearsExperience: c.years,
          },
          similarity: c.similarity,
          cover_letter: letter,
          answers: job.questions.map((question, k) => ({
            question,
            answer: c.answers[k] ?? "",
          })),
          note:
            c.stage === "shortlisted"
              ? "Profil motivé, à appeler cette semaine."
              : null,
          interview_at: interviewAt,
          interview_place: interviewPlace,
          seen_at: c.seen ? sharedAt : null,
          shared_at: sharedAt,
        })
        .select("id")
        .single();
      check(inboundError, "demo inbound application");
      if (c.stage === "interview") {
        await db.from("recruiter_messages").insert({
          inbound_id: inbound!.id,
          sender_id: ownerId,
          template: "interview",
          body: `Bonjour Awa,\n\nMerci pour ta candidature. Nous aimerions te rencontrer à l’entrepôt (porte 2) dans trois jours à 10 h.\n\nLagune Distribution (démo)`,
        });
      }
      count++;
    }
    return { ok: true, mode, candidates: count };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "unknown",
    };
  }
}
