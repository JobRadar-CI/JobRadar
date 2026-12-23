import type { ReactNode } from "react";
import { formatPeriod, formatPhone } from "../pdf/format";
import type { CvExperience, CvProfile, CvVolunteering } from "../schema";
import { monthsOfExperience } from "../score";
import { ICONS, languageLevel } from "./ornaments";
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
  shade,
  tint,
  type FontFamily,
  type Metrics,
  type ResolvedStyle,
} from "./style";

/**
 * One layout engine for the 20 templates. It is written against tiny primitives (Page,
 * View, Text, Link, Image, Icon) so the very same tree renders the PDF
 * (@react-pdf/renderer) and the on-screen preview (HTML, in points): what you see is what
 * you download. All sizes are in PDF points. Reading order follows the tree order, so
 * templates with a side column put the main column first (row-reverse) for recruitment
 * software (ATS). Section titles have no letter spacing for the same reason.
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
  /** A line pictogram (24×24 path): drawing only, no text for the ATS. */
  Icon: (p: { d: string; size: number; color: string }) => ReactNode;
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
const SIDE_WIDTH = 176;

/** Merges styles left to right, dropping empty ones. */
export const sx = (...styles: (Style | false | null | undefined)[]): Style =>
  Object.assign({}, ...styles.filter(Boolean));

/** Colours of one zone of the page (main column, side column, coloured header). */
type Tone = {
  text: string;
  muted: string;
  strong: string;
  accent: string;
  line: string;
  soft: string;
};

type Ctx = {
  P: Prims;
  t: TemplateDef;
  s: ResolvedStyle;
  m: Metrics;
  heading: FontFamily;
  tone: Tone;
};

const lightTone = (accent: string): Tone => ({
  text: "#2B3445",
  muted: "#6B7588",
  strong: INK,
  accent,
  line: tint(accent, 0.75),
  soft: tint(accent, 0.92),
});

const darkTone = (highlight: string): Tone => ({
  text: "#E8ECF3",
  muted: "#C3CBD9",
  strong: WHITE,
  accent: highlight,
  line: "#FFFFFF33",
  soft: "#FFFFFF1A",
});

/** Keeps the colour chosen by the user in every part of the template. */
const highlightOn = (c: { t: TemplateDef }, accent: string) =>
  c.t.design.highlight ?? tint(accent, 0.6);

// --- Titles --------------------------------------------------------------------------

function Title({
  c,
  id,
  children,
}: {
  c: Ctx;
  id: CvSection | "contact";
  children: string;
}) {
  const { P, m, heading, tone, t } = c;
  const { Text, View, Icon } = P;
  const kind = t.design.titles;
  const gap = Math.round(7 * m.gap);
  const base: Style = {
    fontFamily: heading,
    fontWeight: 700,
    fontSize: m.title,
    textTransform: "uppercase",
    color: tone.strong,
  };
  const text = (style?: Style) => (
    <Text minPresenceAhead={30} style={sx(base, style)}>
      {children}
    </Text>
  );
  const row = (items: ReactNode, style?: Style) => (
    <View
      style={sx(
        { flexDirection: "row", alignItems: "center", marginBottom: gap },
        style,
      )}
    >
      {items}
    </View>
  );
  const rule = (style?: Style) => (
    <View
      style={sx(
        { flexGrow: 1, height: 0.8, backgroundColor: tone.line },
        style,
      )}
    />
  );
  switch (kind) {
    case "rule":
      return row(
        <>
          {text({ color: tone.accent })}
          {rule({ marginLeft: 8 })}
        </>,
      );
    case "bar":
      return row(
        <>
          <View
            style={{
              width: 4,
              height: m.title + 4,
              backgroundColor: tone.accent,
              marginRight: 7,
              borderRadius: 2,
            }}
          />
          {text()}
        </>,
      );
    case "underline":
      return (
        <View style={{ marginBottom: gap }}>
          {text({ marginBottom: 3 })}
          <View
            style={{ width: 28, height: 2, backgroundColor: tone.accent }}
          />
        </View>
      );
    case "center":
      return row(
        <>
          {rule()}
          {text({ paddingHorizontal: 9, color: tone.accent })}
          {rule()}
        </>,
      );
    case "pill":
      return row(
        text({
          backgroundColor: tone.accent,
          color: tone.strong === WHITE ? "#111827" : WHITE,
          paddingVertical: 2.5,
          paddingHorizontal: 9,
          borderRadius: 6,
        }),
      );
    case "icon":
      return row(
        <>
          <View
            style={{
              width: m.title + 9,
              height: m.title + 9,
              borderRadius: 5,
              backgroundColor:
                tone.strong === WHITE ? "#FFFFFF1F" : tone.accent,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 7,
            }}
          >
            <Icon d={ICONS[id] ?? ICONS.libre!} size={m.title} color={WHITE} />
          </View>
          {text({ textTransform: "none", fontSize: m.title + 1.5 })}
        </>,
      );
    case "serif":
      return (
        <View style={{ marginBottom: gap }}>
          {text({
            textTransform: "none",
            fontSize: m.title + 3,
            color: tone.accent,
          })}
        </View>
      );
    case "block":
      return (
        <View style={{ marginBottom: gap }}>
          {text({
            backgroundColor: tone.soft,
            color: tone.strong,
            paddingVertical: 3.5,
            paddingHorizontal: 8,
            borderLeftWidth: 3,
            borderLeftColor: tone.accent,
          })}
        </View>
      );
    case "dot":
      return row(
        <>
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 3.5,
              backgroundColor: tone.accent,
              marginRight: 7,
            }}
          />
          {text({ textTransform: "none", fontSize: m.title + 1.5 })}
        </>,
      );
    default:
      return (
        <View
          style={{
            borderBottomWidth: 1.5,
            borderBottomColor: tone.strong,
            paddingBottom: 2,
            marginBottom: gap,
          }}
        >
          {text()}
        </View>
      );
  }
}

// --- Entries -------------------------------------------------------------------------

function Bullet({ c, children }: { c: Ctx; children: string }) {
  const { View, Text } = c.P;
  return (
    <View
      style={{ flexDirection: "row", marginTop: 2 * c.m.gap, paddingLeft: 1 }}
    >
      <Text style={{ width: 10, color: c.tone.accent, fontWeight: 700 }}>
        •
      </Text>
      <Text style={{ flex: 1 }}>{children}</Text>
    </View>
  );
}

/** Title, employer and period; the period goes below the title in narrow columns. */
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
  const head = (
    <Text
      style={{
        fontWeight: 700,
        fontSize: c.m.body + 0.8,
        color: c.tone.strong,
        flex: stacked ? undefined : 1,
      }}
    >
      {title}
      {sub ? (
        <Text style={{ fontWeight: 400, color: c.tone.muted }}>{sub}</Text>
      ) : null}
    </Text>
  );
  const when = period ? (
    <Text
      style={{
        fontSize: c.m.small,
        color: c.tone.accent,
        marginLeft: stacked ? 0 : 8,
      }}
    >
      {period}
    </Text>
  ) : null;
  if (stacked || !period)
    return (
      <View>
        {head}
        {when}
      </View>
    );
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {head}
      {when}
    </View>
  );
}

function Job({
  c,
  job,
  stacked,
  side,
}: {
  c: Ctx;
  job: CvExperience;
  stacked: boolean;
  side: boolean;
}) {
  const { View, Text } = c.P;
  const sub = [job.company && ` · ${job.company}`, job.city && `, ${job.city}`]
    .filter(Boolean)
    .join("");
  const kind = side ? "plain" : c.t.design.jobs;
  const period = formatPeriod(job);
  const bullets = job.bullets.map((b, i) => (
    <Bullet key={i} c={c}>
      {b}
    </Bullet>
  ));
  const head = (below: boolean) => (
    <EntryHead
      c={c}
      title={job.title}
      sub={sub}
      period={period}
      stacked={stacked || below}
    />
  );
  if (kind === "dates")
    return (
      <View wrap={false} style={{ marginBottom: c.m.entry + 3 }}>
        <Text
          style={{
            fontWeight: 700,
            fontSize: c.m.body + 0.8,
            color: c.tone.strong,
          }}
        >
          {job.title}
          <Text style={{ fontWeight: 400, color: c.tone.muted }}>{sub}</Text>
        </Text>
        {period ? (
          <View style={{ flexDirection: "row", marginVertical: 3 }}>
            <Text
              style={{
                fontFamily: c.heading,
                fontWeight: 700,
                fontSize: c.m.body + 0.5,
                color: WHITE,
                backgroundColor: c.tone.accent,
                borderRadius: 4,
                paddingHorizontal: 9,
                paddingVertical: 2.5,
              }}
            >
              {period}
            </Text>
          </View>
        ) : null}
        <View
          style={{
            borderLeftWidth: 1.2,
            borderLeftColor: c.tone.line,
            paddingLeft: 9,
          }}
        >
          {bullets}
        </View>
      </View>
    );
  if (kind === "timeline")
    return (
      <View
        wrap={false}
        style={{
          borderLeftWidth: 1.2,
          borderLeftColor: c.tone.line,
          paddingLeft: 13,
          marginLeft: 4,
          paddingBottom: c.m.entry + 2,
        }}
      >
        <View
          style={{
            position: "absolute",
            left: -5,
            top: 2,
            width: 9,
            height: 9,
            borderRadius: 4.5,
            borderWidth: 1.5,
            borderColor: c.tone.accent,
            backgroundColor: WHITE,
          }}
        />
        {head(true)}
        {bullets}
      </View>
    );
  return (
    <View
      wrap={false}
      style={sx(
        { marginBottom: c.m.entry },
        kind === "border" && {
          borderLeftWidth: 2.5,
          borderLeftColor: c.tone.accent,
          paddingLeft: 10,
        },
        kind === "card" && {
          backgroundColor: c.tone.soft,
          borderRadius: 7,
          paddingHorizontal: 10,
          paddingVertical: 7,
        },
      )}
    >
      {head(false)}
      {bullets}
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

// --- Lists ---------------------------------------------------------------------------

/** Skills and other short lists, in the style of the template. */
function List({ c, items, side }: { c: Ctx; items: string[]; side: boolean }) {
  const { Text, View } = c.P;
  const kind = c.t.design.skills;
  if (kind === "chips" || kind === "outline" || kind === "filled") {
    const chip: Style =
      kind === "outline"
        ? {
            borderWidth: 0.8,
            borderColor: c.tone.accent,
            borderRadius: 6,
            color: c.tone.strong,
          }
        : kind === "filled"
          ? {
              backgroundColor: c.tone.accent,
              color: c.tone.strong === WHITE ? "#111827" : WHITE,
              borderRadius: 4,
            }
          : {
              backgroundColor: c.tone.soft,
              color: c.tone.strong,
              borderRadius: 4,
            };
    return (
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {items.map((item, i) => (
          <Text
            key={i}
            style={sx(chip, {
              paddingHorizontal: 7,
              paddingVertical: 3,
              marginRight: 4,
              marginBottom: 4,
              fontSize: c.m.small,
            })}
          >
            {item}
          </Text>
        ))}
      </View>
    );
  }
  if (kind === "inline" && !side)
    return (
      <Text style={{ fontSize: c.m.body, lineHeight: 1.6 }}>
        {items.join("  ·  ")}
      </Text>
    );
  if (kind === "grid" && !side)
    return (
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {items.map((item, i) => (
          <View key={i} style={{ width: "50%", paddingRight: 8 }}>
            <Bullet c={c}>{item}</Bullet>
          </View>
        ))}
      </View>
    );
  return (
    <View>
      {items.map((item, i) => (
        <View
          key={i}
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            marginBottom: 3 * c.m.gap,
          }}
        >
          <View
            style={{
              width: 4,
              height: 4,
              marginTop: c.m.body * 0.45,
              marginRight: 7,
              backgroundColor: c.tone.accent,
              transform: "rotate(45deg)",
            }}
          />
          <Text style={{ flex: 1 }}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Languages with a gauge, only for the levels the person wrote. */
function Languages({
  c,
  items,
  side,
}: {
  c: Ctx;
  items: string[];
  side: boolean;
}) {
  const { View, Text } = c.P;
  const gauge = c.t.design.gauge;
  if (!gauge) return <List c={c} items={items} side={side} />;
  return (
    <View style={{ flexDirection: side ? "column" : "row", flexWrap: "wrap" }}>
      {items.map((item, i) => {
        const level = languageLevel(item);
        return (
          <View
            key={i}
            style={{
              width: side ? "100%" : "33.3%",
              paddingRight: side ? 0 : 14,
              marginBottom: 6 * c.m.gap,
            }}
          >
            <Text style={{ color: c.tone.strong, marginBottom: 2.5 }}>
              {item}
            </Text>
            {level ? (
              gauge === "dots" ? (
                <View style={{ flexDirection: "row" }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <View
                      key={n}
                      style={{
                        width: 6.5,
                        height: 6.5,
                        borderRadius: 3.25,
                        marginRight: 3.5,
                        backgroundColor:
                          n <= level ? c.tone.accent : c.tone.line,
                      }}
                    />
                  ))}
                </View>
              ) : (
                <View
                  style={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: c.tone.line,
                  }}
                >
                  <View
                    style={{
                      height: 4,
                      borderRadius: 2,
                      width: `${level * 20}%`,
                      backgroundColor: c.tone.accent,
                    }}
                  />
                </View>
              )
            ) : null}
          </View>
        );
      })}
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
  const { side } = opts;
  switch (id) {
    case "profil":
      return (
        <Text style={{ fontSize: c.m.body, lineHeight: 1.45 }}>
          {profile.summary}
        </Text>
      );
    case "experience":
      return profile.experiences.map((job, i) => (
        <Job key={i} c={c} job={job} stacked={opts.stacked} side={side} />
      ));
    case "formation":
      return profile.education.map((e, i) => (
        <View key={i} wrap={false} style={{ marginBottom: 4 * c.m.gap }}>
          <Text>
            <Text style={{ fontWeight: 700, color: c.tone.strong }}>
              {e.degree}
            </Text>
            {[e.school, e.year]
              .filter(Boolean)
              .map((x) => ` · ${x}`)
              .join("")}
          </Text>
        </View>
      ));
    case "competences":
      return <List c={c} items={profile.skills} side={side} />;
    case "langues":
      return <Languages c={c} items={profile.languages} side={side} />;
    case "certifications":
      return profile.certifications.map((x, i) => (
        <Text key={i} style={{ marginBottom: 3 * c.m.gap }}>
          {x}
        </Text>
      ));
    case "permis":
      return <List c={c} items={profile.licenses ?? []} side={side} />;
    case "interets":
      return <List c={c} items={profile.interests ?? []} side={side} />;
    case "projets":
      return (profile.projects ?? []).map((p, i) => (
        <View key={i} wrap={false} style={{ marginBottom: 4 * c.m.gap }}>
          <Text>
            <Text style={{ fontWeight: 700, color: c.tone.strong }}>
              {p.name}
            </Text>
            {p.description ? ` · ${p.description}` : ""}
          </Text>
          {p.link ? (
            <Link
              href={p.link.startsWith("http") ? p.link : `https://${p.link}`}
              style={{
                color: c.tone.accent,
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
  const label = c.t.design.structure === "label" && !side;
  const title = (
    <Title c={c} id={id}>
      {sectionTitle(profile, id)}
    </Title>
  );
  const body = sectionBody(c, profile, id, { side, stacked: label || side });
  if (label)
    return (
      <View
        style={{
          flexDirection: "row",
          marginTop: c.m.section,
          borderTopWidth: 0.8,
          borderTopColor: c.tone.line,
          paddingTop: 7 * c.m.gap,
        }}
      >
        <View style={{ width: 112, paddingRight: 10 }}>{title}</View>
        {/* Content starts just below the title: recruitment software then reads the
            title on its own line. */}
        <View style={{ flex: 1, paddingTop: (c.m.title + 3) * 1.35 }}>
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

type Contact = { icon: string; node: ReactNode };

function contacts(c: Ctx, profile: CvProfile, color: string): Contact[] {
  const { Link } = c.P;
  const { identity } = profile;
  const out: Contact[] = [];
  if (identity.city) out.push({ icon: ICONS.pin!, node: identity.city });
  if (identity.phone)
    out.push({
      icon: ICONS.phone!,
      node: (
        <Link
          href={`tel:${identity.phone.replace(/\s/g, "")}`}
          style={{ color, textDecoration: "none" }}
        >
          {formatPhone(identity.phone)}
        </Link>
      ),
    });
  if (identity.email)
    out.push({
      icon: ICONS.mail!,
      node: (
        <Link
          href={`mailto:${identity.email}`}
          style={{ color, textDecoration: "none" }}
        >
          {identity.email}
        </Link>
      ),
    });
  return out;
}

function ContactList({
  c,
  profile,
  color,
  accent,
  direction,
}: {
  c: Ctx;
  profile: CvProfile;
  color: string;
  accent: string;
  direction: "row" | "column" | "center" | "end";
}) {
  const { View, Text, Icon } = c.P;
  const items = contacts(c, profile, color);
  if (!items.length) return null;
  const row = direction === "row" || direction === "center";
  return (
    <View
      style={{
        flexDirection: row ? "row" : "column",
        flexWrap: row ? "wrap" : "nowrap",
        justifyContent: direction === "center" ? "center" : "flex-start",
        alignItems: direction === "end" ? "flex-end" : "flex-start",
        marginTop: row ? 7 : 0,
      }}
    >
      {items.map((item, i) => (
        <View
          key={i}
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginRight: row ? 13 : 0,
            marginBottom: 3.5,
          }}
        >
          {c.t.design.icons ? (
            <View style={{ marginRight: 5 }}>
              <Icon d={item.icon} size={c.m.small} color={accent} />
            </View>
          ) : null}
          <Text style={{ color, fontSize: c.m.small }}>{item.node}</Text>
        </View>
      ))}
    </View>
  );
}

function Photo({
  c,
  src,
  size,
  ring,
}: {
  c: Ctx;
  src: string | Buffer;
  size: number;
  ring: string;
}) {
  const { Image, View } = c.P;
  const round = c.s.photoShape === "rond";
  const outer = size + 8;
  return (
    <View
      style={{
        width: outer,
        height: outer,
        borderRadius: round ? outer / 2 : 12,
        borderWidth: 2.5,
        borderColor: ring,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/alt-text -- layout primitive: alt="" is set by the HTML renderer */}
      <Image
        src={src}
        style={{
          width: size - 1,
          height: size - 1,
          borderRadius: round ? (size - 1) / 2 : 8,
          objectFit: "cover",
        }}
      />
    </View>
  );
}

/** Figures taken from the CV itself: nothing is estimated or added. */
function Facts({ c, profile }: { c: Ctx; profile: CvProfile }) {
  const { View, Text } = c.P;
  const years = Math.floor(monthsOfExperience(profile) / 12);
  const count = (n: number, one: string, many: string) =>
    n ? [String(n), n > 1 ? many : one] : null;
  const facts = [
    years ? [`${years} an${years > 1 ? "s" : ""}`, "d’expérience"] : null,
    count(profile.experiences.length, "poste", "postes"),
    count(profile.skills.length, "compétence", "compétences"),
    count(profile.languages.length, "langue", "langues"),
  ].filter((f): f is string[] => !!f);
  if (facts.length < 2) return null;
  return (
    <View
      style={{
        flexDirection: "row",
        marginTop: 10,
        borderWidth: 0.8,
        borderColor: c.tone.line,
        borderRadius: 9,
        paddingVertical: 7,
      }}
    >
      {facts.map(([value, label], i) => (
        <View
          key={label}
          style={{
            flex: 1,
            alignItems: "center",
            borderLeftWidth: i ? 0.8 : 0,
            borderLeftColor: c.tone.line,
          }}
        >
          <Text
            style={{
              fontFamily: c.heading,
              fontWeight: 700,
              fontSize: c.m.body + 5,
              color: c.tone.accent,
              lineHeight: 1.2,
            }}
          >
            {value}
          </Text>
          <Text style={{ fontSize: c.m.small - 1, color: c.tone.muted }}>
            {label}
          </Text>
        </View>
      ))}
    </View>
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
  const { m, heading, t, tone } = c;
  const d = t.design;
  const accent = tone.accent;
  const name = profile.identity.fullName ?? "Mon CV";
  const kind = d.header;
  const band = kind === "band";
  const center = kind === "center";
  const scale = d.nameScale ?? 1;
  const strong = band ? WHITE : tone.strong;
  const sub = band ? highlightOn(c, accent) : accent;
  const muted = band ? "#FFFFFFE0" : tone.muted;
  const iconColor = band ? highlightOn(c, accent) : accent;
  const nameBlock = (
    <>
      <Text
        style={{
          fontFamily: heading,
          fontWeight: 700,
          fontSize: m.name * scale,
          color: strong,
          lineHeight: 1.15,
          textAlign: center ? "center" : "left",
        }}
      >
        {name}
      </Text>
      {profile.headline ? (
        <Text
          style={{
            fontSize: m.headline + (kind === "giant" ? 1 : 0),
            marginTop: 4,
            color: sub,
            fontWeight: 700,
            textAlign: center ? "center" : "left",
          }}
        >
          {profile.headline}
        </Text>
      ) : null}
    </>
  );
  const list = (direction: "row" | "column" | "center" | "end") =>
    inSidebar ? null : (
      <ContactList
        c={c}
        profile={profile}
        color={muted}
        accent={iconColor}
        direction={direction}
      />
    );
  const picture =
    photo && !inSidebar ? (
      <Photo c={c} src={photo} size={76} ring={band ? iconColor : accent} />
    ) : null;

  if (kind === "split")
    return (
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-end",
          borderBottomWidth: 2,
          borderBottomColor: tone.strong,
          paddingBottom: 9 * m.gap,
        }}
      >
        <View style={{ flex: 1 }}>{nameBlock}</View>
        <View
          style={{ marginLeft: 12, flexDirection: "row", alignItems: "center" }}
        >
          {list("end")}
          {picture ? <View style={{ marginLeft: 12 }}>{picture}</View> : null}
        </View>
      </View>
    );

  if (center)
    return (
      <View style={{ alignItems: "center" }}>
        {picture ? <View style={{ marginBottom: 8 }}>{picture}</View> : null}
        {nameBlock}
        {list("center")}
        <View
          style={{
            width: 46,
            height: 1.8,
            backgroundColor: accent,
            marginTop: 8,
          }}
        />
      </View>
    );

  const inner = (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {band && picture ? (
        <View style={{ marginRight: 18 }}>{picture}</View>
      ) : null}
      <View style={{ flex: 1 }}>
        {nameBlock}
        {list("row")}
      </View>
      {!band && picture ? (
        <View style={{ marginLeft: 16 }}>{picture}</View>
      ) : null}
    </View>
  );

  if (band || kind === "tintband")
    return (
      <View
        style={{
          backgroundColor: band ? shade(accent, d.shade ?? 0) : tone.soft,
          marginTop: -m.pad,
          marginHorizontal: -m.pad,
          paddingHorizontal: m.pad,
          paddingTop: 30 * m.gap,
          paddingBottom: 22 * m.gap,
        }}
      >
        {d.decor?.includes("rings") ? <Rings c={c} /> : null}
        {inner}
      </View>
    );

  if (kind === "bar")
    return (
      <View
        style={{
          borderLeftWidth: 5,
          borderLeftColor: accent,
          paddingLeft: 13,
        }}
      >
        {inner}
      </View>
    );

  return (
    <View
      style={sx(
        kind === "boxed" && {
          borderWidth: 1.2,
          borderColor: accent,
          borderRadius: 3,
          paddingHorizontal: 16,
          paddingVertical: 12,
        },
      )}
    >
      {inner}
    </View>
  );
}

// --- Decorations ---------------------------------------------------------------------

function Rings({ c }: { c: Ctx }) {
  const { View } = c.P;
  return (
    <>
      {[210, 144, 80].map((size) => (
        <View
          key={size}
          style={{
            position: "absolute",
            top: 22 - size / 2,
            right: 50 - size / 2,
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 1,
            borderColor: "#FFFFFF2B",
          }}
        />
      ))}
    </>
  );
}

function Decor({ c }: { c: Ctx }) {
  const { View } = c.P;
  const decor = c.t.design.decor ?? [];
  const accent = c.tone.accent;
  const at = (style: Style): Style => sx({ position: "absolute" }, style);
  return (
    <>
      {decor.includes("topstripe") ? (
        <View
          fixed
          style={at({
            top: 0,
            left: 0,
            right: 0,
            height: 9,
            backgroundColor: accent,
          })}
        />
      ) : null}
      {decor.includes("leftbar") ? (
        <View
          fixed
          style={at({
            top: 0,
            bottom: 0,
            left: 0,
            width: 9,
            backgroundColor: accent,
          })}
        />
      ) : null}
      {decor.includes("frame") ? (
        <View
          fixed
          style={at({
            top: 17,
            bottom: 17,
            left: 17,
            right: 17,
            borderWidth: 0.9,
            borderColor: accent,
          })}
        />
      ) : null}
      {decor.includes("blob") ? (
        <>
          <View
            style={at({
              top: -80,
              right: -65,
              width: 230,
              height: 230,
              borderRadius: 115,
              backgroundColor: tint(accent, 0.84),
            })}
          />
          <View
            style={at({
              top: 112,
              right: 42,
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: accent,
            })}
          />
        </>
      ) : null}
      {decor.includes("corner") ? (
        <>
          <View
            style={at({
              top: -52,
              left: -52,
              width: 104,
              height: 104,
              borderRadius: 52,
              backgroundColor: accent,
            })}
          />
          <View
            style={at({
              bottom: -66,
              right: -66,
              width: 132,
              height: 132,
              borderRadius: 66,
              backgroundColor: tint(accent, 0.75),
            })}
          />
        </>
      ) : null}
    </>
  );
}

// --- Page ----------------------------------------------------------------------------

export function CvLayout({ P, input }: { P: Prims; input: LayoutInput }) {
  const { profile, template: t, style: s } = input;
  const d = t.design;
  const m = metrics(s);
  const pair = FONT_PAIRS[s.font];
  const c: Ctx = {
    P,
    t,
    s,
    m,
    heading: pair.heading,
    tone: lightTone(s.color),
  };
  const { Page, View, Text } = P;
  const visible = input.sections.filter((id) => hasContent(profile, id));
  const photo = s.photo && t.photo ? (input.photo ?? null) : null;
  const sidebar = d.structure === "sidebar";
  const name = profile.identity.fullName ?? "";
  const extraLeft = d.decor?.includes("leftbar") ? 8 : 0;

  const page: Style = {
    fontFamily: pair.body,
    fontSize: m.body,
    lineHeight: m.lineHeight,
    color: c.tone.text,
    paddingTop: m.pad,
    paddingBottom: m.pad,
    paddingHorizontal: sidebar ? 0 : m.pad,
    backgroundColor: d.paper ?? WHITE,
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
        top: 20,
        right: m.pad,
        fontSize: m.small - 1,
        color: MUTED,
      }}
    />
  ) : null;

  if (sidebar) {
    const kind = d.sideTone ?? "accent";
    const sideBg =
      kind === "dark"
        ? shade(s.color, 0.55)
        : kind === "tint"
          ? tint(s.color, 0.9)
          : s.color;
    const sideTone =
      kind === "tint" ? lightTone(s.color) : darkTone(highlightOn(c, s.color));
    const sc: Ctx = { ...c, tone: sideTone };
    const side = visible.filter((id) => SIDE_SECTIONS.includes(id));
    const main = visible.filter((id) => !SIDE_SECTIONS.includes(id));
    const right = d.side === "right";
    return (
      <Page size={s.format} style={page}>
        <View
          fixed
          style={sx(
            {
              position: "absolute",
              top: 0,
              bottom: 0,
              width: SIDE_WIDTH,
              backgroundColor: sideBg,
            },
            right ? { right: 0 } : { left: 0 },
          )}
        />
        {runningHead}
        {/* Main column first in the tree: read first by recruitment software. */}
        <View style={{ flexDirection: right ? "row" : "row-reverse" }}>
          <View
            style={{
              flex: 1,
              paddingLeft: right ? m.pad : 26,
              paddingRight: right ? 24 : m.pad,
            }}
          >
            <Header c={c} profile={profile} photo={null} inSidebar />
            {main.map((id) => (
              <Section key={id} c={c} profile={profile} id={id} />
            ))}
          </View>
          <View
            style={{
              width: SIDE_WIDTH,
              paddingHorizontal: 18,
              color: sideTone.text,
            }}
          >
            {photo ? (
              <View style={{ alignItems: "center", marginBottom: 6 }}>
                <Photo c={sc} src={photo} size={96} ring={sideTone.accent} />
              </View>
            ) : null}
            <View style={{ marginTop: m.section }}>
              <Title c={sc} id="contact">
                Contact
              </Title>
              <ContactList
                c={sc}
                profile={profile}
                color={sideTone.text}
                accent={sideTone.accent}
                direction="column"
              />
            </View>
            {side.map((id) => (
              <Section key={id} c={sc} profile={profile} id={id} side />
            ))}
          </View>
        </View>
      </Page>
    );
  }

  const columns = d.structure === "columns";
  const side = columns
    ? visible.filter((id) => SIDE_SECTIONS.includes(id) || id === "formation")
    : [];
  const zone: CvSection[] = d.summaryBox
    ? visible.filter((id) => id === "profil" || id === "competences")
    : [];
  const main = visible.filter((id) => !side.includes(id) && !zone.includes(id));
  const sectionList = (ids: CvSection[], inSide = false) =>
    ids.map((id) => (
      <Section key={id} c={c} profile={profile} id={id} side={inSide} />
    ));

  return (
    <Page
      size={s.format}
      style={sx(page, extraLeft ? { paddingLeft: m.pad + extraLeft } : null)}
    >
      <Decor c={c} />
      {runningHead}
      <Header c={c} profile={profile} photo={photo} inSidebar={false} />
      {d.facts ? <Facts c={c} profile={profile} /> : null}
      {zone.length ? (
        <View
          style={{
            marginTop: m.section,
            backgroundColor: c.tone.soft,
            borderRadius: 6,
            paddingHorizontal: 12,
            paddingBottom: 9,
          }}
        >
          {sectionList(zone)}
        </View>
      ) : null}
      {columns ? (
        <View
          style={{
            flexDirection: d.side === "left" ? "row-reverse" : "row",
          }}
        >
          <View style={{ flex: 1 }}>{sectionList(main)}</View>
          <View
            style={{
              width: 156,
              marginLeft: d.side === "left" ? 0 : 20,
              marginRight: d.side === "left" ? 20 : 0,
            }}
          >
            {sectionList(side, true)}
          </View>
        </View>
      ) : (
        sectionList(main)
      )}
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
