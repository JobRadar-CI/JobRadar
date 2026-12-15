import { cleanText } from "@/lib/jobs/normalize";

/**
 * Turns a fetched page into plain text for the extractor. Scripts, styles and
 * navigation are dropped. A schema.org JobPosting (JSON-LD), common on company and
 * job sites, is read first because its fields are explicit. Everything here is data:
 * nothing from the page is ever followed as an instruction.
 */

export type PageFields = {
  title?: string;
  company?: string;
  city?: string;
  contract?: string;
  salary?: string;
  deadline?: string;
};

const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) % 0x110000))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) =>
      String.fromCodePoint(parseInt(n, 16) % 0x110000),
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&eacute;/g, "é")
    .replace(/&egrave;/g, "è")
    .replace(/&agrave;/g, "à")
    .replace(/&ccedil;/g, "ç");

const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, 300) : undefined;

function jobPosting(html: string): Record<string, unknown> | null {
  for (const m of html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data: unknown = JSON.parse(m[1]!.trim());
      const items = Array.isArray(data)
        ? data
        : [
            data,
            ...(((data as { "@graph"?: unknown[] })["@graph"] ??
              []) as unknown[]),
          ];
      const posting = items.find(
        (i) =>
          i &&
          typeof i === "object" &&
          String((i as { "@type"?: unknown })["@type"]).includes("JobPosting"),
      );
      if (posting) return posting as Record<string, unknown>;
    } catch {
      // Invalid JSON-LD: the visible text is used instead.
    }
  }
  return null;
}

function fieldsOf(p: Record<string, unknown>): PageFields {
  const org = p.hiringOrganization as Record<string, unknown> | undefined;
  const loc = (
    Array.isArray(p.jobLocation) ? p.jobLocation[0] : p.jobLocation
  ) as { address?: Record<string, unknown> } | undefined;
  const salary = p.baseSalary as
    | { value?: { value?: unknown; minValue?: unknown; maxValue?: unknown } }
    | undefined;
  const v = salary?.value;
  const amounts = [v?.minValue, v?.maxValue, v?.value]
    .filter((n) => typeof n === "number" || typeof n === "string")
    .join(" - ");
  return {
    title: str(p.title),
    company: str(org?.name),
    city: str(loc?.address?.addressLocality),
    contract: str(
      Array.isArray(p.employmentType) ? p.employmentType[0] : p.employmentType,
    ),
    salary: amounts ? `${amounts} FCFA` : undefined,
    deadline: str(p.validThrough),
  };
}

export function pageToText(
  html: string,
  contentType = "text/html",
): { text: string; fields: PageFields } {
  if (/text\/plain/i.test(contentType))
    return { text: cleanText(html, 12_000) ?? "", fields: {} };
  const posting = jobPosting(html);
  const meta = (name: string) =>
    html.match(
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']*)["']`,
        "i",
      ),
    )?.[1];
  const body = html
    .replace(
      /<(script|style|noscript|svg|template|iframe|nav|footer|header)\b[\s\S]*?<\/\1>/gi,
      " ",
    )
    .replace(/<!--[\s\S]*?-->/g, " ");
  const main =
    body.match(/<(main|article)\b[\s\S]*?<\/\1>/i)?.[0] ??
    body.match(/<body\b[\s\S]*<\/body>/i)?.[0] ??
    body;
  const parts = [
    posting
      ? cleanText(decode(String(posting.description ?? "")), 8_000)
      : null,
    cleanText(
      decode(
        meta("og:title") ?? html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "",
      ),
      300,
    ),
    cleanText(
      decode(meta("og:description") ?? meta("description") ?? ""),
      1_000,
    ),
    cleanText(decode(main), 10_000),
  ].filter((p): p is string => !!p);
  return {
    text: parts.join("\n\n").slice(0, 12_000),
    fields: posting ? fieldsOf(posting) : {},
  };
}
