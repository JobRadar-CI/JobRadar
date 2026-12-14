import type { ReactNode } from "react";
import { formatPeriod, formatPhone } from "../pdf/format";
import type { CvExperience, CvProfile, CvVolunteering } from "../schema";
import type { TemplateDef } from "./manifest";
import {
  hasContent,
  SECTION_LABELS,
  SIDE_SECTIONS,
  type CvSection,
} from "./sections";
import {
  FONT_PAIRS,
  metrics,
  tint,
  type FontFamily,
  type Metrics,
  type ResolvedStyle,
} from "./style";

/**
 * One layout engine for the 20 templates. It is written against tiny primitives (Page,
 * View, Text, Link, Image) so the very same tree renders the PDF (@react-pdf/renderer)
 * and the on-screen preview (HTML, in points): what you see is what you download.
 * All sizes are in PDF points. Reading order follows the tree order, so templates with a
 * side column put the main column first (row-reverse) for recruitment software (ATS).
 */

export type Style = {
  [key: string]: string | number | undefined;
  fontFamily?: FontFamily;
};

export type Prims = {
  Page: (p: {
    size: "A4" | "LETTER";
    style: Style;
    children: ReactNode;
  }) => ReactNode;
  View: (p: {
    style?: Style;
    children?: ReactNode;
    wrap?: boolean;
    fixed?: boolean;
  }) => ReactNode;
  Text: (p: {
    style?: Style;
    children?: ReactNode;
    minPresenceAhead?: number;
    fixed?: boolean;
    render?: (a: { pageNumber: number }) => string;
  }) => ReactNode;
  Link: (p: { href: string; style?: Style; children: ReactNode }) => ReactNode;
  Image: (p: { src: string | Buffer; style: Style }) => ReactNode;
};

export type LayoutInput = {
  profile: CvProfile;
  template: TemplateDef;
  style: ResolvedStyle;
  /** Visible sections, in order. */
  sections: CvSection[];
  /** Photo (data URI, URL or bytes) when the style shows it and the template allows it. */
  photo?: string | Buffer | null;
};

export const INK = "#16202E";
export const MUTED = "#53647A";
export const LINE = "#DFE6EE";
const WHITE = "#FFFFFF";

/** Merges styles left to right, dropping empty ones. */
export const sx = (...styles: (Style | false | null | undefined)[]): Style =>
  Object.assign({}, ...styles.filter(Boolean));

type Ctx = {
  P: Prims;
  t: TemplateDef;
  s: ResolvedStyle;
  m: Metrics;
  heading: FontFamily;
  body: FontFamily;
  accent: string;
  /** Text colour inside the current column (white on a dark side column). */
  onDark?: boolean;
};

// --- Small pieces --------------------------------------------------------------------

function Title({ c, children }: { c: Ctx; children: string }) {
  const { P, m, accent, heading, t } = c;
  const { Text, View } = P;
  const base: Style = {
    fontFamily: heading,
    fontWeight: 700,
    fontSize: m.title,
    // No letter spacing: it splits "PROFIL" into "P R O F I L" for recruitment software.
    textTransform: "uppercase",
    marginBottom: Math.round(5 * m.gap),
    color: accent,
  };
  if (c.onDark)
    return (
      <Text
        minPresenceAhead={30}
        style={sx(base, {
          color: WHITE,
          borderBottomWidth: 0.75,
          borderBottomColor: "#FFFFFF66",
          paddingBottom: 2,
        })}
      >
        {children}
      </Text>
    );
  switch (t.design.titles) {
    case "bar":
      return (
        <Text
          minPresenceAhead={30}
          style={sx(base, {
            color: INK,
            borderLeftWidth: 3,
            borderLeftColor: accent,
            paddingLeft: 6,
          })}
        >
          {children}
        </Text>
      );
    case "rule":
      return (
        <Text
          minPresenceAhead={30}
          style={sx(base, {
            borderBottomWidth: 0.75,
            borderBottomColor: LINE,
            paddingBottom: 2,
          })}
        >
          {children}
        </Text>
      );
    case "underline":
      return (
        <View style={{ marginBottom: Math.round(6 * m.gap) }}>
          <Text
            minPresenceAhead={30}
            style={sx(base, { color: INK, marginBottom: 2 })}
          >
            {children}
          </Text>
          <View style={{ width: 26, height: 2, backgroundColor: accent }} />
        </View>
      );
    case "center":
      return (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: Math.round(6 * m.gap),
          }}
        >
          <View style={{ flexGrow: 1, height: 0.75, backgroundColor: LINE }} />
          <Text
            minPresenceAhead={30}
            style={sx(base, { marginBottom: 0, paddingHorizontal: 8 })}
          >
            {children}
          </Text>
          <View style={{ flexGrow: 1, height: 0.75, backgroundColor: LINE }} />
        </View>
      );
    case "small":
      return (
        <Text
          minPresenceAhead={30}
          style={sx(base, { fontSize: m.small, color: accent })}
        >
          {children}
        </Text>
      );
    case "pill":
      return (
        <View
          style={{ flexDirection: "row", marginBottom: Math.round(6 * m.gap) }}
        >
          <Text
            minPresenceAhead={30}
            style={sx(base, {
              marginBottom: 0,
              backgroundColor: tint(accent, 0.88),
              paddingVertical: 2,
              paddingHorizontal: 7,
              borderRadius: 8,
            })}
          >
            {children}
          </Text>
        </View>
      );
    default:
      return (
        <Text minPresenceAhead={30} style={base}>
          {children}
        </Text>
      );
  }
}

function Bullet({ c, children }: { c: Ctx; children: string }) {
  const { View, Text } = c.P;
  return (
    <View
      style={{ flexDirection: "row", marginTop: 2 * c.m.gap, paddingLeft: 3 }}
    >
      <Text style={{ width: 9 }}>•</Text>
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

/** Period on the right, or below the title in narrow columns. */
function EntryHead({
  c,
  title,
  sub,
  period,
  stacked,
}: {
  c: Ctx;
  title: string;
  sub: string;
  period: string;
  stacked: boolean;
}) {
  const { View, Text } = c.P;
  const muted = c.onDark ? "#FFFFFFCC" : MUTED;
  const head = (
    <Text style={{ fontWeight: 700, flex: stacked ? undefined : 1 }}>
      {title}
      {sub ? (
        <Text style={{ fontWeight: 400, color: muted }}>{sub}</Text>
      ) : null}
    </Text>
  );
  if (stacked || !period)
    return (
      <View>
        {head}
        {period ? (
          <Text style={{ fontSize: c.m.small, color: muted }}>{period}</Text>
        ) : null}
      </View>
    );
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {head}
      <Text style={{ fontSize: c.m.small, color: muted, marginLeft: 8 }}>
        {period}
      </Text>
    </View>
  );
}

function Job({
  c,
  job,
  stacked,
}: {
  c: Ctx;
  job: CvExperience;
  stacked: boolean;
}) {
  const { View } = c.P;
  const sub = [job.company && ` · ${job.company}`, job.city && `, ${job.city}`]
    .filter(Boolean)
    .join("");
  const timeline = c.t.design.timeline;
  return (
    <View
      wrap={false}
      style={sx(
        { marginBottom: c.m.entry },
        timeline && {
          borderLeftWidth: 1.5,
          borderLeftColor: tint(c.accent, 0.55),
          paddingLeft: 12,
          marginLeft: 4,
          paddingBottom: 2,
          marginBottom: 0,
        },
      )}
    >
      {timeline ? (
        <View
          style={{
            position: "absolute",
            left: -5,
            top: 2,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: c.accent,
          }}
        />
      ) : null}
      <EntryHead
        c={c}
        title={job.title}
        sub={sub}
        period={formatPeriod(job)}
        stacked={stacked || !!timeline}
      />
      {job.bullets.map((b, i) => (
        <Bullet key={i} c={c}>
          {b}
        </Bullet>
      ))}
      {timeline ? <View style={{ height: c.m.entry }} /> : null}
    </View>
  );
}

function Volunteer({
  c,
  v,
  stacked,
}: {
  c: Ctx;
  v: CvVolunteering;
  stacked: boolean;
}) {
  const { View, Text } = c.P;
  return (
    <View wrap={false} style={{ marginBottom: c.m.entry }}>
      <EntryHead
        c={c}
        title={v.role}
        sub={v.organization ? ` · ${v.organization}` : ""}
        period={formatPeriod({ start: v.start, end: v.end, current: !v.end })}
        stacked={stacked}
      />
      {v.description ? (
        <Text style={{ marginTop: 2 }}>{v.description}</Text>
      ) : null}
    </View>
  );
}

/** "A · B · C" in the main column, one per line in a side column. */
function List({
  c,
  items,
  inline,
}: {
  c: Ctx;
  items: string[];
  inline: boolean;
}) {
  const { Text, View } = c.P;
  if (inline)
    return <Text style={{ lineHeight: 1.5 }}>{items.join("  ·  ")}</Text>;
  return (
    <View>
      {items.map((item, i) => (
        <Text key={i} style={{ marginBottom: 2 * c.m.gap }}>
          {item}
        </Text>
      ))}
    </View>
  );
}

// --- Sections ------------------------------------------------------------------------

function sectionBody(
  c: Ctx,
  profile: CvProfile,
  id: CvSection,
  opts: { side: boolean; stacked: boolean },
): ReactNode {
  const { Text, View, Link } = c.P;
  const inline = !opts.side;
  switch (id) {
    case "profil":
      return <Text>{profile.summary}</Text>;
    case "experience":
      return profile.experiences.map((job, i) => (
        <Job key={i} c={c} job={job} stacked={opts.stacked} />
      ));
    case "formation":
      return profile.education.map((e, i) => (
        <View key={i} wrap={false} style={{ marginBottom: 3 * c.m.gap }}>
          <Text>
            <Text style={{ fontWeight: 700 }}>{e.degree}</Text>
            {[e.school, e.year]
              .filter(Boolean)
              .map((x) => ` · ${x}`)
              .join("")}
          </Text>
        </View>
      ));
    case "competences":
      return <List c={c} items={profile.skills} inline={inline} />;
    case "langues":
      return <List c={c} items={profile.languages} inline={inline} />;
    case "certifications":
      return <List c={c} items={profile.certifications} inline={false} />;
    case "permis":
      return <List c={c} items={profile.licenses ?? []} inline={inline} />;
    case "interets":
      return <List c={c} items={profile.interests ?? []} inline={inline} />;
    case "projets":
      return (profile.projects ?? []).map((p, i) => (
        <View key={i} wrap={false} style={{ marginBottom: 4 * c.m.gap }}>
          <Text>
            <Text style={{ fontWeight: 700 }}>{p.name}</Text>
            {p.description ? ` · ${p.description}` : ""}
          </Text>
          {p.link ? (
            <Link
              href={p.link.startsWith("http") ? p.link : `https://${p.link}`}
              style={{
                color: c.accent,
                fontSize: c.m.small,
                textDecoration: "none",
              }}
            >
              {p.link}
            </Link>
          ) : null}
        </View>
      ));
    case "benevolat":
      return (profile.volunteering ?? []).map((v, i) => (
        <Volunteer key={i} c={c} v={v} stacked={opts.stacked} />
      ));
    case "references":
      return <Text>Références disponibles sur demande.</Text>;
    case "libre":
      return (profile.custom?.items ?? []).map((item, i) => (
        <Bullet key={i} c={c}>
          {item}
        </Bullet>
      ));
  }
}

const sectionTitle = (profile: CvProfile, id: CvSection) =>
  id === "libre"
    ? (profile.custom?.title ?? SECTION_LABELS.libre)
    : SECTION_LABELS[id];

function Section({
  c,
  profile,
  id,
  side = false,
}: {
  c: Ctx;
  profile: CvProfile;
  id: CvSection;
  side?: boolean;
}) {
  const { View } = c.P;
  const margin = c.t.layout === "margin" && !side;
  const title = <Title c={c}>{sectionTitle(profile, id)}</Title>;
  const body = sectionBody(c, profile, id, { side, stacked: margin || side });
  if (margin)
    return (
      <View style={{ flexDirection: "row", marginTop: c.m.section }}>
        <View style={{ width: 96, paddingRight: 10 }}>{title}</View>
        {/* Content starts one line below the title, under a thin rule: recruitment
            software then reads the title on its own line. */}
        <View
          style={{
            flex: 1,
            marginTop: c.m.title * 0.75,
            paddingTop: c.m.title * 0.9,
            borderTopWidth: 0.75,
            borderTopColor: LINE,
          }}
        >
          {body}
        </View>
      </View>
    );
  return (
    <View style={{ marginTop: c.m.section }}>
      {title}
      {body}
    </View>
  );
}

// --- Header --------------------------------------------------------------------------

function contactLine(
  c: Ctx,
  profile: CvProfile,
  color: string,
  column = false,
) {
  const { Text, Link, View } = c.P;
  const { identity } = profile;
  const parts: ReactNode[] = [];
  if (identity.city) parts.push(identity.city);
  if (identity.phone)
    parts.push(
      <Link
        key="tel"
        href={`tel:${identity.phone.replace(/\s/g, "")}`}
        style={{ color, textDecoration: "none" }}
      >
        {formatPhone(identity.phone)}
      </Link>,
    );
  if (identity.email)
    parts.push(
      <Link
        key="mail"
        href={`mailto:${identity.email}`}
        style={{ color, textDecoration: "none" }}
      >
        {identity.email}
      </Link>,
    );
  if (!parts.length) return null;
  if (column)
    return (
      <View>
        {parts.map((p, i) => (
          <Text key={i} style={{ color, fontSize: c.m.small, marginBottom: 2 }}>
            {p}
          </Text>
        ))}
      </View>
    );
  return (
    <Text style={{ color, fontSize: c.m.small, marginTop: 4 }}>
      {parts.flatMap((p, i) => (i ? ["  ·  ", p] : [p]))}
    </Text>
  );
}

function Photo({
  c,
  src,
  size = 64,
}: {
  c: Ctx;
  src: string | Buffer;
  size?: number;
}) {
  const { Image } = c.P;
  return (
    // eslint-disable-next-line jsx-a11y/alt-text -- layout primitive: alt="" is set by the HTML renderer
    <Image
      src={src}
      style={{
        width: size,
        height: size,
        borderRadius: c.s.photoShape === "rond" ? size / 2 : 6,
        objectFit: "cover",
      }}
    />
  );
}

function Header({
  c,
  profile,
  photo,
  inSidebar,
}: {
  c: Ctx;
  profile: CvProfile;
  photo?: string | Buffer | null;
  inSidebar: boolean;
}) {
  const { View, Text } = c.P;
  const { m, accent, heading, t } = c;
  const name = profile.identity.fullName ?? "Mon CV";
  const kind = t.design.header;
  const band = kind === "band";
  const nameStyle: Style = {
    fontFamily: heading,
    fontWeight: 700,
    fontSize: m.name,
    color: band ? WHITE : INK,
    lineHeight: 1.15,
  };
  const headline = profile.headline ? (
    <Text
      style={{
        fontSize: m.headline,
        marginTop: 3,
        color: band ? tint(accent, 0.75) : accent,
        fontWeight: 700,
      }}
    >
      {profile.headline}
    </Text>
  ) : null;
  const muted = band ? "#FFFFFFD9" : MUTED;
  const showPhoto = photo && !inSidebar;

  if (kind === "split")
    return (
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-end",
          borderBottomWidth: 2,
          borderBottomColor: accent,
          paddingBottom: 8 * m.gap,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={nameStyle}>{name}</Text>
          {headline}
        </View>
        <View style={{ alignItems: "flex-end", marginLeft: 12 }}>
          {contactLine(c, profile, muted, true)}
        </View>
      </View>
    );

  const center = kind === "center";
  const inner = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: center ? "center" : "flex-start",
      }}
    >
      <View
        style={{
          flex: center ? undefined : 1,
          alignItems: center ? "center" : "flex-start",
        }}
      >
        <Text style={sx(nameStyle, center && { textAlign: "center" })}>
          {name}
        </Text>
        {headline}
        {inSidebar ? null : contactLine(c, profile, muted)}
        {center ? (
          <View
            style={{
              width: 40,
              height: 1.5,
              backgroundColor: accent,
              marginTop: 8,
            }}
          />
        ) : null}
      </View>
      {showPhoto && !center ? (
        <View style={{ marginLeft: 14 }}>
          <Photo c={c} src={photo} />
        </View>
      ) : null}
    </View>
  );

  if (band)
    return (
      <View
        style={{
          backgroundColor: accent,
          marginTop: -m.pad,
          marginHorizontal: -m.pad,
          paddingHorizontal: m.pad,
          paddingVertical: 24 * m.gap,
        }}
      >
        {inner}
      </View>
    );
  return (
    <View
      style={sx(
        kind === "rule" && {
          borderBottomWidth: 1,
          borderBottomColor: LINE,
          paddingBottom: 10 * m.gap,
        },
        t.layout === "shapes" && { paddingTop: 18 },
      )}
    >
      {inner}
    </View>
  );
}

// --- Page ----------------------------------------------------------------------------

export function CvLayout({ P, input }: { P: Prims; input: LayoutInput }) {
  const { profile, template: t, style: s } = input;
  const m = metrics(s);
  const pair = FONT_PAIRS[s.font];
  const c: Ctx = {
    P,
    t,
    s,
    m,
    heading: pair.heading,
    body: pair.body,
    accent: s.color,
  };
  const { Page, View, Text } = P;
  const visible = input.sections.filter((id) => hasContent(profile, id));
  const photo = s.photo && t.photo ? (input.photo ?? null) : null;
  const sidebar = t.layout === "sidebar";
  const name = profile.identity.fullName ?? "";

  const page: Style = {
    fontFamily: c.body,
    fontSize: m.body,
    lineHeight: m.lineHeight,
    color: INK,
    paddingTop: m.pad,
    paddingBottom: m.pad,
    paddingHorizontal: sidebar ? 0 : m.pad,
    backgroundColor: WHITE,
  };

  // Name repeated at the top of page 2 and after (PDF only).
  const runningHead = name ? (
    <Text
      fixed
      render={({ pageNumber }) =>
        pageNumber > 1 ? `${name} · page ${pageNumber}` : ""
      }
      style={{
        position: "absolute",
        top: 14,
        right: m.pad,
        fontSize: m.small - 1,
        color: MUTED,
      }}
    />
  ) : null;

  const shapes =
    t.layout === "shapes" ? (
      t.design.shapes === "corner" ? (
        <View
          style={{
            position: "absolute",
            top: -70,
            left: -70,
            width: 150,
            height: 150,
            backgroundColor: tint(c.accent, 0.35),
            transform: "rotate(45deg)",
          }}
        />
      ) : (
        <View
          style={{
            position: "absolute",
            top: -60,
            right: -50,
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: tint(c.accent, 0.82),
          }}
        />
      )
    ) : null;
  const shapeBar =
    t.layout === "shapes" ? (
      <View
        fixed
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: 6,
          backgroundColor: c.accent,
        }}
      />
    ) : null;

  if (sidebar) {
    const tone = t.design.sidebar ?? "accent";
    const sideBg =
      tone === "dark"
        ? "#1F2937"
        : tone === "tint"
          ? tint(c.accent, 0.9)
          : c.accent;
    const dark = tone !== "tint";
    const side = visible.filter((id) => SIDE_SECTIONS.includes(id));
    const main = visible.filter((id) => !SIDE_SECTIONS.includes(id));
    const sc: Ctx = { ...c, onDark: dark };
    const sideText = dark ? WHITE : INK;
    const W = 172;
    return (
      <Page size={s.format} style={page}>
        <View
          fixed
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: W,
            backgroundColor: sideBg,
          }}
        />
        {runningHead}
        <View style={{ flexDirection: "row-reverse" }}>
          {/* Main column first: read first by recruitment software. */}
          <View style={{ flex: 1, paddingLeft: 24, paddingRight: m.pad }}>
            <Header c={c} profile={profile} photo={photo} inSidebar />
            {main.map((id) => (
              <Section key={id} c={c} profile={profile} id={id} />
            ))}
          </View>
          <View style={{ width: W, paddingHorizontal: 16, color: sideText }}>
            {photo ? (
              <View style={{ alignItems: "center", marginBottom: 12 }}>
                <Photo c={sc} src={photo} size={84} />
              </View>
            ) : null}
            <View>
              <Title c={sc}>Contact</Title>
              {contactLine(sc, profile, sideText, true)}
            </View>
            {side.map((id) => (
              <Section key={id} c={sc} profile={profile} id={id} side />
            ))}
          </View>
        </View>
      </Page>
    );
  }

  const dense = t.layout === "dense";
  const zone: CvSection[] = dense
    ? visible.filter((id) => id === "profil" || id === "competences")
    : [];
  const rest = visible.filter((id) => !zone.includes(id));

  return (
    <Page
      size={s.format}
      style={sx(page, t.layout === "shapes" && { paddingLeft: m.pad + 6 })}
    >
      {shapeBar}
      {shapes}
      {runningHead}
      <Header c={c} profile={profile} photo={photo} inSidebar={false} />
      {zone.length ? (
        <View
          style={{
            marginTop: m.section,
            backgroundColor: tint(c.accent, 0.94),
            borderRadius: 4,
            paddingHorizontal: 10,
            paddingBottom: 8,
          }}
        >
          {zone.map((id) => (
            <Section key={id} c={c} profile={profile} id={id} />
          ))}
        </View>
      ) : null}
      {rest.map((id) => (
        <Section key={id} c={c} profile={profile} id={id} />
      ))}
    </Page>
  );
}

/** The CV as plain text, in reading order (M3 export « Copier en texte »). */
export function cvPlainText(profile: CvProfile, sections: CvSection[]): string {
  const lines: string[] = [];
  const { identity } = profile;
  if (identity.fullName) lines.push(identity.fullName);
  if (profile.headline) lines.push(profile.headline);
  const contact = [
    identity.city,
    identity.phone && formatPhone(identity.phone),
    identity.email,
  ]
    .filter(Boolean)
    .join(" · ");
  if (contact) lines.push(contact);
  for (const id of sections) {
    if (!hasContent(profile, id)) continue;
    lines.push("", sectionTitle(profile, id).toUpperCase());
    switch (id) {
      case "profil":
        lines.push(profile.summary ?? "");
        break;
      case "experience":
        for (const job of profile.experiences) {
          lines.push(
            [job.title, job.company, job.city].filter(Boolean).join(" · ") +
              (job.start ? ` (${formatPeriod(job)})` : ""),
          );
          for (const b of job.bullets) lines.push(`- ${b}`);
        }
        break;
      case "formation":
        for (const e of profile.education)
          lines.push([e.degree, e.school, e.year].filter(Boolean).join(" · "));
        break;
      case "competences":
        lines.push(profile.skills.join(", "));
        break;
      case "langues":
        lines.push(profile.languages.join(", "));
        break;
      case "certifications":
        lines.push(...profile.certifications);
        break;
      case "projets":
        for (const p of profile.projects ?? [])
          lines.push(
            [p.name, p.description, p.link].filter(Boolean).join(" · "),
          );
        break;
      case "benevolat":
        for (const v of profile.volunteering ?? [])
          lines.push(
            [v.role, v.organization, v.description].filter(Boolean).join(" · "),
          );
        break;
      case "permis":
        lines.push((profile.licenses ?? []).join(", "));
        break;
      case "interets":
        lines.push((profile.interests ?? []).join(", "));
        break;
      case "references":
        lines.push("Références disponibles sur demande.");
        break;
      case "libre":
        for (const item of profile.custom?.items ?? []) lines.push(`- ${item}`);
        break;
    }
  }
  return lines.join("\n").trim();
}
