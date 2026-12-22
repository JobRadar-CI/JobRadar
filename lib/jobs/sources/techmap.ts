import { createHash } from "node:crypto";
import { z } from "zod";
import {
  cleanText,
  cleanTitle,
  cleanUrl,
  normalizeCity,
  normalizeContract,
  offerDates,
  parseDate,
  parseSalaryFcfa,
} from "../normalize";
import type { FetchParams, JobSourceAdapter, NormalizedJob } from "../types";

/**
 * Techmap « Daily International Job Postings » API, through RapidAPI.
 * Documentation: https://jobdatafeeds.com/job-api-overview (endpoint, parameters,
 * fields). Storing and showing offers is allowed, reselling the raw data is not
 * (https://jobdatafeeds.com/faq).
 *
 * The free Basic plan includes 100 requests a month (10 offers each) and does NOT stop
 * there: extra requests are billed. So a run happens at most once a day, reads one day
 * of offers and never more than MAX_PAGES pages (93 requests in a 31-day month).
 */
export const PAGE_SIZE = 10;
export const MAX_PAGES = 3;
/** Offers created two days ago: the API's own default, late enough to be complete. */
export const LOOKBACK_DAYS = 2;
/** Shorter than a day, longer than three of the 6-hour cron ticks. */
export const MIN_INTERVAL_HOURS = 20;
/** The free plan allows 1 request a second. */
const PAUSE_MS = 1_100;
const RETRY_MS = 2_000;
const TIMEOUT_MS = 20_000;

const text = z.string().nullish().catch(null);
const list = z.array(z.string()).nullish().catch(null);

/** Only the fields we read; a malformed field is ignored, not the whole offer. */
const jsonLdSchema = z.object({
  identifier: text,
  title: text,
  url: text,
  description: text,
  datePosted: text,
  validThrough: text,
  employmentType: text,
  hiringOrganization: z.object({ name: text }).nullish().catch(null),
  jobLocation: z
    .object({
      address: z.object({ addressLocality: text }).nullish().catch(null),
    })
    .nullish()
    .catch(null),
  baseSalary: z
    .object({
      currency: text,
      value: z
        .object({
          minValue: z.number().nullish().catch(null),
          maxValue: z.number().nullish().catch(null),
          unitText: text,
        })
        .nullish()
        .catch(null),
    })
    .nullish()
    .catch(null),
});

export const techmapJobSchema = z.object({
  title: text,
  company: text,
  city: text,
  countryCode: text,
  dateCreated: text,
  dateExpired: text,
  dateActive: text,
  contractType: list,
  workType: list,
  skills: list,
  jsonLD: jsonLdSchema.nullish().catch(null),
});
export type TechmapJob = z.input<typeof techmapJobSchema>;

const responseSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  result: z.array(z.unknown()),
});

/** The description comes as Markdown; the app shows plain text. */
function fromMarkdown(value: string | null | undefined): string | null {
  if (!value) return null;
  return cleanText(
    value
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/(\*\*|__|`)/g, "")
      .replace(/^\s*[*+]\s+/gm, "- ")
      .replace(/\\([\\`*_{}[\]()#+\-.!])/g, "$1"),
  );
}

/** Full-time / part-time say nothing about the contract: they are left out. */
function contractOf(job: z.output<typeof techmapJobSchema>) {
  const words = [
    ...(job.contractType ?? []),
    ...(job.workType ?? []),
    job.jsonLD?.employmentType ?? "",
  ]
    .filter((w) => !/full|part/i.test(w))
    .join(" ")
    .replace(/temporary/gi, "temporaire");
  return normalizeContract(words);
}

/** Only a monthly salary in FCFA is shown: nothing is converted or guessed. */
function salaryOf(job: z.output<typeof techmapJobSchema>) {
  const salary = job.jsonLD?.baseSalary;
  if (
    salary?.currency?.toUpperCase() !== "XOF" ||
    salary.value?.unitText?.toUpperCase() !== "MONTH"
  )
    return { min: null, max: null };
  const min = parseSalaryFcfa(salary.value.minValue).min;
  const max = parseSalaryFcfa(salary.value.maxValue).max;
  return { min: min ?? max, max: max ?? min };
}

export function normalizeTechmap(
  raw: unknown,
  now: Date,
): NormalizedJob | null {
  const parsed = techmapJobSchema.safeParse(raw);
  if (!parsed.success) return null;
  const job = parsed.data;
  const ld = job.jsonLD;
  if (job.countryCode && job.countryCode.toLowerCase() !== "ci") return null;
  const title = cleanTitle(job.title ?? ld?.title);
  const applyUrl = cleanUrl(ld?.url);
  // An offer nobody can apply to is of no use.
  if (!title || !applyUrl) return null;
  const expires = job.dateExpired ?? ld?.validThrough ?? job.dateActive;
  const end = parseDate(expires);
  if (end && end <= now) return null;
  const salary = salaryOf(job);
  return {
    externalId:
      ld?.identifier?.slice(0, 200) ||
      createHash("sha256").update(applyUrl).digest("hex"),
    title,
    company: cleanText(job.company ?? ld?.hiringOrganization?.name, 200),
    city: normalizeCity(job.city ?? ld?.jobLocation?.address?.addressLocality),
    country: "CI",
    contractType: contractOf(job),
    salaryMin: salary.min,
    salaryMax: salary.max,
    currency: "XOF",
    description: fromMarkdown(ld?.description),
    skills: (job.skills ?? [])
      .flatMap((s) => (s.trim() ? [s.trim().slice(0, 80)] : []))
      .slice(0, 40),
    applyUrl,
    ...offerDates(job.dateCreated ?? ld?.datePosted, expires, now),
  };
}

const day = (date: Date) => date.toISOString().slice(0, 10);

type Env = Record<string, string | undefined>;

export function createTechmapSource({
  env = process.env,
  fetcher = fetch,
  sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
}: {
  env?: Env;
  fetcher?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
} = {}): JobSourceAdapter {
  let requests = 0;
  // Told by RapidAPI on every answer. At 0 the next request is billed, not refused.
  let quota: { remaining: number; resetAt: number } | null = null;
  const remaining = () =>
    quota && Date.now() < quota.resetAt ? quota.remaining : null;
  const readQuota = (headers: Headers) => {
    const left = headers.get("x-ratelimit-requests-remaining");
    const reset = Number(headers.get("x-ratelimit-requests-reset"));
    if (left === null || !Number.isFinite(Number(left))) return;
    quota = {
      remaining: Number(left),
      resetAt: Date.now() + (reset > 0 ? reset : 3600) * 1000,
    };
  };

  async function search({ country, since, until, page = 1 }: FetchParams) {
    const key = env.TECHMAP_API_KEY?.trim();
    const host = env.TECHMAP_API_HOST?.trim().toLowerCase();
    if (!key || !host)
      throw new Error("Techmap: TECHMAP_API_KEY ou TECHMAP_API_HOST manquante");
    // The key is only ever sent to RapidAPI.
    if (!/^[a-z0-9-]+\.p\.rapidapi\.com$/.test(host))
      throw new Error(
        "Techmap: TECHMAP_API_HOST doit finir par .p.rapidapi.com",
      );

    const url = new URL(`https://${host}/api/v2/jobs/search`);
    url.searchParams.set("countryCode", country.toLowerCase());
    // Always set: without a date the API answers for « today minus 2 days » only.
    const from = day(since);
    const to = until ? day(until) : from;
    if (from === to) url.searchParams.set("dateCreated", from);
    else {
      url.searchParams.set("dateCreatedMin", from);
      url.searchParams.set("dateCreatedMax", to);
    }
    url.searchParams.set("isDuplicate", "false");
    url.searchParams.set("isActive", "true");
    url.searchParams.set("page", String(page));

    const call = async () => {
      const left = remaining();
      if (left !== null && left <= 0)
        throw new Error("Techmap: quota gratuit du mois épuisé");
      if (requests++ > 0) await sleep(PAUSE_MS);
      const response = await fetcher(url, {
        headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": host },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "error",
        cache: "no-store",
      });
      readQuota(response.headers);
      return response;
    };
    let response = await call();
    if (response.status === 429) {
      await sleep(RETRY_MS);
      response = await call();
    }
    if (!response.ok) throw new Error(`Techmap: HTTP ${response.status}`);
    const body = responseSchema.safeParse(
      await response.json().catch(() => null),
    );
    if (!body.success) throw new Error("Techmap: réponse inattendue");
    return body.data;
  }

  return {
    name: "techmap",
    kind: "api",
    maxPages: MAX_PAGES,
    pageSize: PAGE_SIZE,
    lookbackDays: LOOKBACK_DAYS,
    minIntervalHours: MIN_INTERVAL_HOURS,
    async fetchJobs(params) {
      try {
        return (await search(params)).result;
      } catch (error) {
        // A failed later page must not lose the offers already paid for in quota.
        if ((params.page ?? 1) === 1) throw error;
        console.warn(
          `[techmap] page=${params.page} failed: ${error instanceof Error ? error.message.slice(0, 100) : "unknown"}`,
        );
        return [];
      }
    },
    async total(params) {
      return (await search(params)).totalCount;
    },
    remainingRequests: remaining,
    normalize: normalizeTechmap,
  };
}

export const techmapSource = createTechmapSource();
