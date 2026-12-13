import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { CvProfile } from "../schema";
import { formatPeriod, formatPhone, type CvTemplate } from "./format";

/**
 * CV templates (CLAUDE.md §11): one column, real selectable text, embedded fonts, so that
 * recruitment software (ATS) can read them. "Clair" is sober; "Moderne" adds a navy band.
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

const themes = {
  clair: StyleSheet.create({
    page: { paddingVertical: 40, paddingHorizontal: 44 },
    header: {
      borderBottomWidth: 1,
      borderBottomColor: LINE,
      paddingBottom: 12,
    },
    name: { color: NAVY },
    headline: { color: NAVY },
    contact: {},
    sectionTitle: { color: BLUE },
  }),
  moderne: StyleSheet.create({
    page: { paddingBottom: 40 },
    header: {
      backgroundColor: NAVY,
      paddingVertical: 26,
      paddingHorizontal: 44,
    },
    name: { color: "#FFFFFF" },
    headline: { color: MINT },
    contact: { color: "#C9D3DF" },
    sectionTitle: {
      color: MINT_700,
      borderLeftWidth: 3,
      borderLeftColor: MINT,
      paddingLeft: 6,
    },
  }),
};

function Section({
  title,
  template,
  children,
}: {
  title: string;
  template: CvTemplate;
  children: React.ReactNode;
}) {
  return (
    <View style={base.section} wrap={false}>
      <Text style={[base.sectionTitle, themes[template].sectionTitle]}>
        {title}
      </Text>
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
  const body = template === "moderne" ? { paddingHorizontal: 44 } : {};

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

        <View style={body}>
          {profile.summary ? (
            <Section title="Profil" template={template}>
              <Text>{profile.summary}</Text>
            </Section>
          ) : null}

          {profile.experiences.length ? (
            <View style={base.section}>
              <Text style={[base.sectionTitle, t.sectionTitle]}>
                Expérience
              </Text>
              {profile.experiences.map((job, i) => (
                <View key={i} style={base.job} wrap={false}>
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
          ) : null}

          {profile.education.length ? (
            <Section title="Formation" template={template}>
              {profile.education.map((e, i) => (
                <Text key={i} style={{ marginBottom: 2 }}>
                  <Text style={base.jobTitle}>{e.degree}</Text>
                  {e.school ? ` · ${e.school}` : ""}
                  {e.year ? ` · ${e.year}` : ""}
                </Text>
              ))}
            </Section>
          ) : null}

          {profile.skills.length ? (
            <Section title="Compétences" template={template}>
              <Text style={base.inline}>{profile.skills.join("  ·  ")}</Text>
            </Section>
          ) : null}

          {profile.languages.length ? (
            <Section title="Langues" template={template}>
              <Text>{profile.languages.join("  ·  ")}</Text>
            </Section>
          ) : null}

          {profile.certifications.length ? (
            <Section title="Certifications" template={template}>
              {profile.certifications.map((c, i) => (
                <Text key={i}>{c}</Text>
              ))}
            </Section>
          ) : null}
        </View>
      </Page>
    </Document>
  );
}
