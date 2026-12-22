import { describe, expect, it, vi } from "vitest";
import { enrichByRules } from "@/lib/jobs/enrich";
import { getEmbedder } from "@/lib/jobs/embed";
import { runJobsPipeline } from "@/lib/jobs/pipeline";
import { configuredSources } from "@/lib/jobs/sources";
import {
  createTechmapSource,
  MAX_PAGES,
  normalizeTechmap,
  type TechmapJob,
} from "@/lib/jobs/sources/techmap";
import { normalizedJobSchema } from "@/lib/jobs/types";

// Simulated responses, shaped like the documented ones. No real offer, no network.
const NOW = new Date("2026-12-22T12:00:00Z");
const ENV = {
  TECHMAP_API_KEY: "test-key-not-real",
  TECHMAP_API_HOST: "daily-international-job-postings.p.rapidapi.com",
};

const offer = (n = 1, over: Partial<TechmapJob> = {}): TechmapJob => ({
  title: `Comptable ${n}`,
  company: `Entreprise fictive ${n}`,
  city: "Cocody",
  countryCode: "ci",
  dateCreated: "2026-12-20T08:00:00.000Z",
  contractType: ["Permanent"],
  workType: ["Fulltime"],
  skills: ["Excel"],
  jsonLD: {
    identifier: `id-${n}`,
    url: `https://jobs.example.com/${n}`,
    description:
      "## Poste\n**Tenue** des comptes. [Détails](https://x.example)",
  },
  ...over,
});

const page = (from: number, count: number, totalCount = count) =>
  Response.json({
    totalCount,
    result: Array.from({ length: count }, (_, i) => offer(from + i)),
  });

function source(...responses: Response[]) {
  const fetcher = vi.fn<typeof fetch>();
  for (const r of responses) fetcher.mockResolvedValueOnce(r);
  const sleep = vi.fn(async () => {});
  return {
    fetcher,
    sleep,
    adapter: createTechmapSource({ env: ENV, fetcher, sleep }),
  };
}

const since = new Date("2026-12-20T12:00:00Z");
const urlOf = (call: unknown[]) => call[0] as URL;

describe("techmap requests", () => {
  it("asks for one day of Ivorian offers, without duplicates or expired ones", async () => {
    const { adapter, fetcher } = source(page(1, 2));
    await adapter.fetchJobs({ country: "CI", since });
    const url = urlOf(fetcher.mock.calls[0]!);
    expect(url.origin + url.pathname).toBe(
      "https://daily-international-job-postings.p.rapidapi.com/api/v2/jobs/search",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      countryCode: "ci",
      dateCreated: "2026-12-20",
      isDuplicate: "false",
      isActive: "true",
      page: "1",
    });
    expect(fetcher.mock.calls[0]![1]!.headers).toEqual({
      "X-RapidAPI-Key": ENV.TECHMAP_API_KEY,
      "X-RapidAPI-Host": ENV.TECHMAP_API_HOST,
    });
  });

  it("asks for a date range when an end is given, and reads the total", async () => {
    const { adapter, fetcher } = source(page(1, 10, 147));
    expect(await adapter.total!({ country: "CI", since, until: NOW })).toBe(
      147,
    );
    const params = urlOf(fetcher.mock.calls[0]!).searchParams;
    expect(params.get("dateCreatedMin")).toBe("2026-12-20");
    expect(params.get("dateCreatedMax")).toBe("2026-12-22");
    expect(params.has("dateCreated")).toBe(false);
  });

  it("waits between requests and retries once after a 429", async () => {
    const { adapter, fetcher, sleep } = source(
      new Response("", { status: 429 }),
      page(1, 1),
    );
    expect(await adapter.fetchJobs({ country: "CI", since })).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sleep.mock.calls).toEqual([[2000], [1100]]);
  });

  it("stops before the first request that would be billed", async () => {
    const last = page(1, 10, 30);
    last.headers.set("x-ratelimit-requests-remaining", "0");
    last.headers.set("x-ratelimit-requests-reset", "86400");
    const { adapter, fetcher } = source(last);
    await adapter.fetchJobs({ country: "CI", since });
    expect(adapter.remainingRequests!()).toBe(0);
    await expect(adapter.total!({ country: "CI", since })).rejects.toThrow(
      "quota",
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("fails on page 1 but keeps what was read when a later page fails", async () => {
    const bad = () => new Response("", { status: 500 });
    await expect(
      source(bad()).adapter.fetchJobs({ country: "CI", since }),
    ).rejects.toThrow("HTTP 500");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await source(bad()).adapter.fetchJobs({ country: "CI", since, page: 2 }),
    ).toEqual([]);
    expect(warn.mock.calls.join()).not.toContain(ENV.TECHMAP_API_KEY);
    warn.mockRestore();
  });

  it("never sends the key without configuration or outside RapidAPI", async () => {
    const fetcher = vi.fn<typeof fetch>();
    for (const env of [
      {},
      { ...ENV, TECHMAP_API_HOST: "evil.example.com" },
      { ...ENV, TECHMAP_API_HOST: "a.p.rapidapi.com.evil.com" },
    ])
      await expect(
        createTechmapSource({ env, fetcher }).fetchJobs({
          country: "CI",
          since,
        }),
      ).rejects.toThrow("TECHMAP_API");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("is collected once configured", () => {
    const { sources } = configuredSources({
      JOBRADAR_CATALOG_SOURCE: "techmap",
    });
    expect(sources.map((s) => s.name)).toEqual(["techmap"]);
  });
});

describe("techmap offers", () => {
  it("turns a posting into a catalogue offer", () => {
    const job = normalizeTechmap(offer(), NOW)!;
    expect(normalizedJobSchema.safeParse(job).success).toBe(true);
    expect(job).toMatchObject({
      externalId: "id-1",
      title: "Comptable 1",
      city: "Abidjan · Cocody",
      country: "CI",
      contractType: "CDI",
      salaryMin: null,
      description: "Poste\nTenue des comptes. Détails",
      applyUrl: "https://jobs.example.com/1",
    });
  });

  it("guesses neither the contract nor the salary", () => {
    const usd = offer(1, {
      contractType: ["DirectEmployment"],
      workType: ["Fulltime"],
      jsonLD: {
        url: "https://jobs.example.com/1",
        baseSalary: {
          currency: "XOF",
          value: { minValue: 3_000_000, unitText: "YEAR" },
        },
      },
    });
    expect(normalizeTechmap(usd, NOW)).toMatchObject({
      contractType: null,
      salaryMin: null,
    });
    const monthly = offer(1, {
      jsonLD: {
        url: "https://jobs.example.com/1",
        baseSalary: {
          currency: "XOF",
          value: { minValue: 200_000, maxValue: 300_000, unitText: "MONTH" },
        },
      },
    });
    expect(normalizeTechmap(monthly, NOW)).toMatchObject({
      salaryMin: 200_000,
      salaryMax: 300_000,
    });
  });

  it("drops offers from elsewhere, expired, or without a link", () => {
    expect(normalizeTechmap(offer(1, { countryCode: "sn" }), NOW)).toBeNull();
    expect(
      normalizeTechmap(offer(1, { dateExpired: "2026-12-01" }), NOW),
    ).toBeNull();
    expect(normalizeTechmap(offer(1, { jsonLD: null }), NOW)).toBeNull();
    expect(normalizeTechmap("garbage", NOW)).toBeNull();
  });
});

/** The few database calls of the pipeline, in memory. */
function fakeDb(lastRunAt: string | null) {
  const saved: unknown[] = [];
  const rows = Object.assign(Promise.resolve({ data: [] }), {
    eq: () => rows,
    in: () => rows,
    gt: () => rows,
  });
  const db = {
    from: (table: string) => ({
      upsert: (value: unknown) => {
        if (table === "jobs") {
          saved.push(...(value as unknown[]));
          return Promise.resolve({ error: null });
        }
        const data = { id: "src", status: "active", last_run_at: lastRunAt };
        return { select: () => ({ single: async () => ({ data }) }) };
      },
      select: () => rows,
      update: () => ({ eq: async () => ({}) }),
    }),
  };
  return { db: db as never, saved };
}

const enricher = {
  name: "rules",
  enrich: async (job: Parameters<typeof enrichByRules>[0]) =>
    enrichByRules(job),
};

describe("techmap in the pipeline", () => {
  const run = (adapter: ReturnType<typeof source>["adapter"], db: never) =>
    runJobsPipeline({
      db,
      source: adapter,
      enricher,
      embedder: getEmbedder(),
      now: NOW,
    });

  it("stays within the page limit and saves the offers", async () => {
    const { adapter, fetcher } = source(
      page(1, 10, 80),
      page(11, 10, 80),
      page(21, 10, 80),
      page(31, 10, 80),
    );
    const { db, saved } = fakeDb(null);
    const result = await run(adapter, db);
    expect(result).toMatchObject({ ok: true, stats: { saved: 30 } });
    expect(fetcher).toHaveBeenCalledTimes(MAX_PAGES);
    expect(saved).toHaveLength(30);
    expect(urlOf(fetcher.mock.calls[0]!).searchParams.get("dateCreated")).toBe(
      "2026-12-20",
    );
  });

  it("stops at a short page", async () => {
    const { adapter, fetcher } = source(page(1, 4));
    await run(adapter, fakeDb(null).db);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("runs at most once a day", async () => {
    const recent = source(page(1, 1));
    await run(recent.adapter, fakeDb("2026-12-22T00:00:00Z").db);
    expect(recent.fetcher).not.toHaveBeenCalled();
    const due = source(page(1, 1));
    await run(due.adapter, fakeDb("2026-12-21T12:00:00Z").db);
    expect(due.fetcher).toHaveBeenCalledTimes(1);
  });
});
