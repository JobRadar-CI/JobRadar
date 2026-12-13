import type { ReactNode } from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { CvProfile } from "../schema";
import {
  formatPeriod,
  formatPhone,
  SECTION_ORDER,
  type CvSection,
  type CvTemplate,
} from "./format";

/**
 * CV templates (CLAUDE.md §11): one column, real selectable text, embedded fonts, so that
 * recruitment software (ATS) can read them. "Clair" is sober; "Moderne" adds a navy band;
 * "Compact" fits a rich career on one dense page; "Premier emploi" puts education first.
 */

const NAVY = "#081D35";
const MINT = "#27D9A0";
const MINT_700 = "#0B7F5D";
const BLUE = "#2563EB";
const MUTED = "#53647A";
const LINE = "#DFE6EE";

const base = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 10, color: NAVY, lineHeight: 1.4 },
  name: { fontFamily: "Poppins", fontWeight: 700, fontSize: 22 },
  headline: { fontSize: 11.5, marginTop: 2 },
  contact: { fontSize: 9.5, color: MUTED, marginTop: 4 },
  section: { marginTop: 14 },
  sectionTitle: {
    fontFamily: "Poppins",
    fontWeight: 700,
    // No letter spacing: it splits "PROFIL" into "P R O F I L" for recruitment software.
    fontSize: 10.5,
    textTransform: "uppercase",
    marginBottom: 5,
  },
  job: { marginBottom: 8 },
  jobHead: { flexDirection: "row", justifyContent: "space-between" },
  jobTitle: { fontWeight: 700 },
  period: { fontSize: 9, color: MUTED },
  company: { color: MUTED },
  bullet: { flexDirection: "row", marginTop: 2, paddingLeft: 4 },
  dot: { width: 10 },
  bulletText: { flex: 1 },
  inline: { lineHeight: 1.5 },
});

type Style = Parameters<typeof StyleSheet.create>[0][string];
type Theme = Record<
  | "page"
  | "header"
  | "body"
  | "name"
  | "headline"
  | "contact"
  | "section"
  | "sectionTitle"
  | "job",
  Style
>;

const themes: Record<CvTemplate, Theme> = {
  clair: StyleSheet.create({
    page: { paddingVertical: 40, paddingHorizontal: 44 },
    header: {
      borderBottomWidth: 1,
      borderBottomColor: LINE,
      paddingBottom: 12,
    },
    body: {},
    name: { color: NAVY },
    headline: { color: NAVY },
    contact: {},
    section: {},
    sectionTitle: { color: BLUE },
    job: {},
  }),
  moderne: StyleSheet.create({
    page: { paddingBottom: 40 },
    header: {
      backgroundColor: NAVY,
      paddingVertical: 26,
      paddingHorizontal: 44,
    },
    body: { paddingHorizontal: 44 },
    name: { color: "#FFFFFF" },
    headline: { color: MINT },
    contact: { color: "#C9D3DF" },
    section: {},
    sectionTitle: {
      color: MINT_700,
      borderLeftWidth: 3,
      borderLeftColor: MINT,
      paddingLeft: 6,
    },
    job: {},
  }),
  compact: StyleSheet.create({
    page: {
      paddingVertical: 28,
      paddingHorizontal: 34,
      fontSize: 9,
      lineHeight: 1.3,
    },
    header: {
      borderBottomWidth: 1,
      borderBottomColor: NAVY,
      paddingBottom: 6,
    },
    body: {},
    name: { color: NAVY, fontSize: 17 },
    headline: { color: NAVY, fontSize: 10 },
    contact: { fontSize: 8.5, marginTop: 2 },
    section: { marginTop: 8 },
    sectionTitle: {
      color: NAVY,
      fontSize: 9.5,
      marginBottom: 3,
      borderBottomWidth: 0.5,
      borderBottomColor: LINE,
    },
    job: { marginBottom: 5 },
  }),
  premier: StyleSheet.create({
    page: { paddingVertical: 40, paddingHorizontal: 44 },
    header: {
      borderBottomWidth: 2,
      borderBottomColor: MINT,
      paddingBottom: 12,
    },
    body: {},
    name: { color: NAVY },
    headline: { color: MINT_700 },
    contact: {},
    section: {},
    sectionTitle: { color: MINT_700 },
    job: {},
  }),
};

function Section({
  title,
  theme,
  children,
}: {
  title: string;
  theme: Theme;
  children: ReactNode;
}) {
  return (
    <View style={[base.section, theme.section]} wrap={false}>
      <Text style={[base.sectionTitle, theme.sectionTitle]}>{title}</Text>
      {children}
    </View>
  );
}

export function CvDocument({
  profile,
  template,
}: {
  profile: CvProfile;
  template: CvTemplate;
}) {
  const t = themes[template];
  const { identity } = profile;
  const contact = [
    identity.city,
    identity.phone && formatPhone(identity.phone),
    identity.email,
  ]
    .filter(Boolean)
    .join("  ·  ");

  const sections: Record<CvSection, ReactNode> = {
    profil: profile.summary ? (
      <Section key="profil" title="Profil" theme={t}>
        <Text>{profile.summary}</Text>
      </Section>
    ) : null,
    experience: profile.experiences.length ? (
      <View key="experience" style={[base.section, t.section]}>
        <Text style={[base.sectionTitle, t.sectionTitle]}>Expérience</Text>
        {profile.experiences.map((job, i) => (
          <View key={i} style={[base.job, t.job]} wrap={false}>
            <View style={base.jobHead}>
              <Text style={base.jobTitle}>
                {job.title}
                {job.company ? (
                  <Text style={base.company}> · {job.company}</Text>
                ) : null}
                {job.city ? (
                  <Text style={base.company}>, {job.city}</Text>
                ) : null}
              </Text>
              <Text style={base.period}>{formatPeriod(job)}</Text>
            </View>
            {job.bullets.map((b, j) => (
              <View key={j} style={base.bullet}>
                <Text style={base.dot}>•</Text>
                <Text style={base.bulletText}>{b}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    ) : null,
    formation: profile.education.length ? (
      <Section key="formation" title="Formation" theme={t}>
        {profile.education.map((e, i) => (
          <Text key={i} style={{ marginBottom: 2 }}>
            <Text style={base.jobTitle}>{e.degree}</Text>
            {e.school ? ` · ${e.school}` : ""}
            {e.year ? ` · ${e.year}` : ""}
          </Text>
        ))}
      </Section>
    ) : null,
    competences: profile.skills.length ? (
      <Section key="competences" title="Compétences" theme={t}>
        <Text style={base.inline}>{profile.skills.join("  ·  ")}</Text>
      </Section>
    ) : null,
    langues: profile.languages.length ? (
      <Section key="langues" title="Langues" theme={t}>
        <Text>{profile.languages.join("  ·  ")}</Text>
      </Section>
    ) : null,
    certifications: profile.certifications.length ? (
      <Section key="certifications" title="Certifications" theme={t}>
        {profile.certifications.map((c, i) => (
          <Text key={i}>{c}</Text>
        ))}
      </Section>
    ) : null,
  };

  return (
    <Document
      title={`CV ${identity.fullName ?? ""}`.trim()}
      author={identity.fullName ?? undefined}
      creator="JobRadar"
      producer="JobRadar"
      language="fr"
    >
      <Page size="A4" style={[base.page, t.page]}>
        <View style={t.header}>
          <Text style={[base.name, t.name]}>
            {identity.fullName ?? "Mon CV"}
          </Text>
          {profile.headline ? (
            <Text style={[base.headline, t.headline]}>{profile.headline}</Text>
          ) : null}
          {contact ? (
            <Text style={[base.contact, t.contact]}>{contact}</Text>
          ) : null}
        </View>
        <View style={t.body}>
          {SECTION_ORDER[template].map((key) => sections[key])}
        </View>
      </Page>
    </Document>
  );
}
