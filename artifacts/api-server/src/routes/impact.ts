import { Router, type IRouter } from "express";
import { db, impactQuoteSnapshotsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import {
  GetImpactLeaderboardQueryParams,
  GetImpactLeaderboardResponse,
  GetImpactSummaryResponse,
} from "@workspace/api-zod";
import {
  additionalLeaders,
  annualFilingMetricsByTicker,
  employeeCountsByTicker,
  type LeaderInput,
} from "../lib/impact-data";
import { getImpactPortraits } from "../lib/impact-portraits";

const router: IRouter = Router();

const DATA_NOTE =
  "Market capitalization and provider daily percentage change are refreshed from CNBC about every 60 seconds; exchange delays may apply. Quote timestamps are shown in UTC. Market caps display in USD billions. A non-USD provider market cap is converted by dividing its local-currency amount by the Frankfurter daily reference rate (local-currency units per USD); each converted profile shows the rate date, rate, and direct dated-rate URL. Historical market-cap score and rank comparisons are collected prospectively from the start of snapshot collection; periods without enough complete history are identified rather than estimated. Dated employee counts in people are shown only when a company filing provides a count and reporting date; each available profile links directly to that filing, and approximate counts are labeled. Filing-reported compensation expense and income tax expense are shown only where a direct filing value is available, with fiscal year, source line item, original reported unit, and filing link. Reported USD millions are converted to USD billions by dividing by 1,000; these figures are not otherwise currency-converted. Payroll and tax cohort totals remain unavailable because coverage, fiscal years, and filing definitions are not consistently comparable. Other employee counts, market value created, ecosystem investment, philanthropy, customer productivity, and downstream-business value remain unavailable where dated comparable evidence is absent. No unavailable figure is estimated or treated as zero.";

const HISTORY_PERIODS = [
  { key: "oneDay", days: 1 },
  { key: "sevenDays", days: 7 },
  { key: "thirtyDays", days: 30 },
] as const;

type HistoryStatus =
  | "available"
  | "insufficient_history"
  | "incomplete_history"
  | "unavailable";
type ScoreMovement = {
  status: HistoryStatus;
  baselineAt: string | null;
  scoreChangeUsdBn: number | null;
  scoreChangePct: number | null;
  rankChange: number | null;
};
type LeaderHistory = Record<(typeof HISTORY_PERIODS)[number]["key"], ScoreMovement>;
type RankedQuote = {
  id: string;
  ticker: string;
  marketCapUsdBn: number;
  dailyChangePct: number;
  quoteAsOf: string | null;
  quoteCurrencyCode: string;
  fxRateLocalPerUsd: number | null;
};

const unavailableMovement = (): ScoreMovement => ({
  status: "unavailable",
  baselineAt: null,
  scoreChangeUsdBn: null,
  scoreChangePct: null,
  rankChange: null,
});

function emptyLeaderHistory(): LeaderHistory {
  return {
    oneDay: unavailableMovement(),
    sevenDays: unavailableMovement(),
    thirtyDays: unavailableMovement(),
  };
}

type Quote = {
  quoteTime: number;
  marketCapUsdBn: number;
  dailyChangePct: number;
  realTime: boolean;
  currencyCode: string;
  fxRateLocalPerUsd: number | null;
};

type QuoteSnapshot = {
  quotes: Map<string, Quote>;
  fetchedAt: string;
  fxAsOf: string;
};

type CnbcQuote = {
  symbol?: string;
  code?: number;
  last?: string;
  previous_day_closing?: string;
  last_time?: string;
  mktcapView?: string;
  change_pct?: string;
  realTime?: string;
  currencyCode?: string;
};

type CnbcResponse = {
  FormattedQuoteResult?: {
    FormattedQuote?: CnbcQuote[];
  };
};

type FxResponse = {
  date: string;
  rates: Record<string, number>;
};

type FxSnapshot = {
  date: string;
  fetchedAt: number;
  rates: Map<string, number>;
};

const leaders: LeaderInput[] = [
  {
    id: "jeff-bezos",
    name: "Jeff Bezos",
    role: "Founder & Executive Chair",
    company: "Amazon",
    ticker: "AMZN",
    sector: "Commerce & logistics",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/AMZN",
  },
  {
    id: "jensen-huang",
    name: "Jensen Huang",
    role: "Co-founder, President & CEO",
    company: "NVIDIA",
    ticker: "NVDA",
    sector: "Semiconductors",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/NVDA",
  },
  {
    id: "tim-cook",
    name: "Tim Cook",
    role: "CEO",
    company: "Apple",
    ticker: "AAPL",
    sector: "Consumer technology",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/AAPL",
  },
  {
    id: "satya-nadella",
    name: "Satya Nadella",
    role: "Chairman & CEO",
    company: "Microsoft",
    ticker: "MSFT",
    sector: "Enterprise technology",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/MSFT",
  },
  {
    id: "larry-page",
    name: "Larry Page",
    role: "Co-founder",
    company: "Alphabet",
    ticker: "GOOGL",
    sector: "Internet & AI",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/GOOGL",
  },
  {
    id: "mark-zuckerberg",
    name: "Mark Zuckerberg",
    role: "Founder, Chairman & CEO",
    company: "Meta",
    ticker: "META",
    sector: "Internet & AI",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/META",
  },
  {
    id: "lisa-su",
    name: "Lisa Su",
    role: "Chair & CEO",
    company: "AMD",
    ticker: "AMD",
    sector: "Semiconductors",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/AMD",
  },
  {
    id: "elon-musk",
    name: "Elon Musk",
    role: "CEO",
    company: "Tesla",
    ticker: "TSLA",
    sector: "Automotive & energy",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/TSLA",
  },
  {
    id: "dara-khosrowshahi",
    name: "Dara Khosrowshahi",
    role: "CEO",
    company: "Uber",
    ticker: "UBER",
    sector: "Mobility & delivery",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/UBER",
  },
  {
    id: "brian-chesky",
    name: "Brian Chesky",
    role: "Co-founder & CEO",
    company: "Airbnb",
    ticker: "ABNB",
    sector: "Travel & hospitality",
    country: "United States",
    sourceUrl: "https://www.cnbc.com/quotes/ABNB",
  },
  ...additionalLeaders,
];

let cachedSnapshot: QuoteSnapshot | undefined;
let inFlightSnapshot: Promise<QuoteSnapshot> | undefined;
const CACHE_TTL_MS = 60_000;
let cachedFxSnapshot: FxSnapshot | undefined;
const FX_CACHE_TTL_MS = 24 * 60 * 60_000;

function parseMarketCap(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.replaceAll(",", "").match(/^\$?\s*([\d.]+)\s*([TBMK])?$/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = match[2]?.toUpperCase();
  if (!Number.isFinite(amount)) return null;
  if (unit === "T") return amount * 1000;
  if (unit === "B") return amount;
  if (unit === "M") return amount / 1000;
  if (unit === "K") return amount / 1_000_000;
  return amount / 1_000_000_000;
}

async function fetchQuotes(tickers: string[]): Promise<Map<string, Quote>> {
  const url = new URL(
    "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol",
  );
  url.searchParams.set("symbols", tickers.join("|"));
  url.searchParams.set("requestMethod", "quick");
  url.searchParams.set("noform", "1");
  url.searchParams.set("partnerId", "2");
  url.searchParams.set("fund", "1");
  url.searchParams.set("exthrs", "1");

  const response = await fetch(url, {
    headers: {
      "Accept": "application/json",
      "Origin": "https://www.cnbc.com",
      "Referer": "https://www.cnbc.com/",
      "User-Agent": "ImpactIndex/1.0 (public market quote display)",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`Quote provider returned ${response.status}`);
  }

  const payload = (await response.json()) as CnbcResponse;
  const quotes = new Map<string, Quote>();
  for (const result of payload.FormattedQuoteResult?.FormattedQuote ?? []) {
    if (result.code !== 0 || !result.symbol) continue;
    const marketCapUsdBn = parseMarketCap(result.mktcapView);
    if (marketCapUsdBn === null) continue;
    const quoteTime = Date.parse(result.last_time ?? "");
    const change = Number.parseFloat((result.change_pct ?? "").replace("%", ""));
    quotes.set(result.symbol, {
      quoteTime: Number.isFinite(quoteTime) ? quoteTime : 0,
      marketCapUsdBn,
      dailyChangePct: Number.isFinite(change) ? change : 0,
      realTime: result.realTime === "true",
      currencyCode: result.currencyCode ?? "USD",
      fxRateLocalPerUsd: null,
    });
  }
  return quotes;
}

async function getFxSnapshot(currencies: string[]): Promise<FxSnapshot> {
  if (
    cachedFxSnapshot &&
    Date.now() - cachedFxSnapshot.fetchedAt < FX_CACHE_TTL_MS &&
    currencies.every((currency) => currency === "USD" || cachedFxSnapshot?.rates.has(currency))
  ) {
    return cachedFxSnapshot;
  }

  const foreignCurrencies = [...new Set(currencies.filter((currency) => currency !== "USD"))];
  if (foreignCurrencies.length === 0) {
    return { date: new Date().toISOString().slice(0, 10), fetchedAt: Date.now(), rates: new Map() };
  }

  try {
    const url = new URL("https://api.frankfurter.dev/v1/latest");
    url.searchParams.set("base", "USD");
    url.searchParams.set("symbols", foreignCurrencies.join(","));
    const response = await fetch(url, {
      headers: { "User-Agent": "ImpactIndex/1.0 (daily FX normalization)" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`FX provider returned ${response.status}`);
    const payload = (await response.json()) as FxResponse;
    const rates = new Map(Object.entries(payload.rates));
    if (!foreignCurrencies.every((currency) => Number(rates.get(currency)) > 0)) {
      throw new Error("FX provider omitted a required currency.");
    }
    cachedFxSnapshot = {
      date: payload.date.slice(0, 10),
      fetchedAt: Date.now(),
      rates,
    };
    return cachedFxSnapshot;
  } catch (error) {
    if (
      cachedFxSnapshot &&
      foreignCurrencies.every((currency) => cachedFxSnapshot?.rates.has(currency))
    ) {
      return cachedFxSnapshot;
    }
    throw error;
  }
}

async function getQuoteSnapshot(): Promise<QuoteSnapshot> {
  if (cachedSnapshot && Date.now() - Date.parse(cachedSnapshot.fetchedAt) < CACHE_TTL_MS) {
    return cachedSnapshot;
  }
  if (inFlightSnapshot) return inFlightSnapshot;

  inFlightSnapshot = (async () => {
    const symbols = [...new Set(leaders.map(({ ticker }) => ticker))];
    const quotes = await fetchQuotes(symbols);
    const fx = await getFxSnapshot(
      [...quotes.values()].map((quote) => quote.currencyCode),
    );
    for (const [ticker, quote] of quotes) {
      if (quote.currencyCode === "USD") continue;
      const localUnitsPerUsd = fx.rates.get(quote.currencyCode);
      if (!localUnitsPerUsd) {
        quotes.delete(ticker);
        continue;
      }
      quote.fxRateLocalPerUsd = Number(localUnitsPerUsd);
      quote.marketCapUsdBn /= localUnitsPerUsd;
    }
    if (quotes.size === 0) {
      throw new Error("The live quote provider did not return any usable prices.");
    }
    const snapshot = { quotes, fetchedAt: new Date().toISOString(), fxAsOf: fx.date };
    cachedSnapshot = snapshot;
    return snapshot;
  })();

  try {
    return await inFlightSnapshot;
  } finally {
    inFlightSnapshot = undefined;
  }
}

async function storeQuoteSnapshot(ranked: RankedQuote[], capturedAt: string): Promise<void> {
  const capturedAtDate = new Date(capturedAt);
  await db
    .insert(impactQuoteSnapshotsTable)
    .values(
      ranked.map((leader, index) => ({
        leaderId: leader.id,
        ticker: leader.ticker,
        capturedAt: capturedAtDate,
        quoteAsOf: leader.quoteAsOf ? new Date(leader.quoteAsOf) : null,
        marketCapUsdBn: leader.marketCapUsdBn,
        dailyChangePct: leader.dailyChangePct,
        rank: index + 1,
        quoteCurrencyCode: leader.quoteCurrencyCode,
        fxRateLocalPerUsd: leader.fxRateLocalPerUsd,
      })),
    )
    .onConflictDoNothing();
}

type HistoryRow = {
  leader_id: string;
  interval_days: number;
  baseline_at: Date | null;
  baseline_score: number | null;
  baseline_rank: number | null;
  first_at: Date | null;
};

async function loadLeaderHistory(
  ranked: RankedQuote[],
  capturedAt: string,
): Promise<Map<string, LeaderHistory>> {
  const leaderIds = sql.join(
    ranked.map(({ id }) => sql`${id}`),
    sql`, `,
  );
  const result = await db.execute(sql<HistoryRow>`
    WITH requested_leaders AS (
      SELECT unnest(ARRAY[${leaderIds}]::text[]) AS leader_id
    ),
    periods(interval_days) AS (VALUES (1), (7), (30)),
    first_snapshots AS (
      SELECT leader_id, MIN(captured_at) AS first_at
      FROM impact_quote_snapshots
      WHERE leader_id IN (SELECT leader_id FROM requested_leaders)
      GROUP BY leader_id
    )
    SELECT
      requested_leaders.leader_id,
      periods.interval_days,
      baseline.captured_at AS baseline_at,
      baseline.market_cap_usd_bn AS baseline_score,
      baseline.rank AS baseline_rank,
      first_snapshots.first_at
    FROM requested_leaders
    CROSS JOIN periods
    LEFT JOIN first_snapshots
      ON first_snapshots.leader_id = requested_leaders.leader_id
    LEFT JOIN LATERAL (
      SELECT captured_at, market_cap_usd_bn, rank
      FROM impact_quote_snapshots
      WHERE leader_id = requested_leaders.leader_id
        AND captured_at <= ${new Date(capturedAt)}::timestamptz - (periods.interval_days * INTERVAL '1 day')
        AND captured_at >= ${new Date(capturedAt)}::timestamptz - (periods.interval_days * INTERVAL '1 day') - INTERVAL '6 hours'
      ORDER BY captured_at DESC
      LIMIT 1
    ) AS baseline ON TRUE
  `);

  const history = new Map<string, LeaderHistory>(
    ranked.map(({ id }) => [id, emptyLeaderHistory()]),
  );
  const rows = result.rows as unknown as HistoryRow[];
  for (const row of rows) {
    const leaderHistory = history.get(row.leader_id);
    const currentIndex = ranked.findIndex(({ id }) => id === row.leader_id);
    const period = HISTORY_PERIODS.find(({ days }) => days === Number(row.interval_days));
    if (!leaderHistory || currentIndex < 0 || !period) continue;

    if (
      row.baseline_at &&
      row.baseline_score !== null &&
      row.baseline_rank !== null
    ) {
      const scoreChangeUsdBn =
        ranked[currentIndex].marketCapUsdBn - Number(row.baseline_score);
      leaderHistory[period.key] = {
        status: "available",
        baselineAt: new Date(row.baseline_at).toISOString(),
        scoreChangeUsdBn,
        scoreChangePct:
          Number(row.baseline_score) === 0
            ? null
            : (scoreChangeUsdBn / Number(row.baseline_score)) * 100,
        rankChange: Number(row.baseline_rank) - (currentIndex + 1),
      };
      continue;
    }

    const targetAt =
      Date.parse(capturedAt) - Number(row.interval_days) * 24 * 60 * 60_000;
    leaderHistory[period.key] = {
      ...unavailableMovement(),
      status:
        row.first_at && new Date(row.first_at).getTime() <= targetAt
          ? "incomplete_history"
          : "insufficient_history",
    };
  }
  return history;
}

async function buildLeaderboard() {
  const snapshot = await getQuoteSnapshot();
  let portraits = new Map<
    string,
    {
      portraitUrl: string | null;
      portraitSourceUrl: string | null;
      portraitAttribution: string | null;
    }
  >();
  try {
    portraits = await getImpactPortraits(
      leaders.map(({ name, wikipediaTitle }) => ({ name, wikipediaTitle })),
    );
  } catch {
    // Keep rankings available if Wikimedia is temporarily unreachable.
  }
  const available = leaders.flatMap((leader) => {
    const quote = snapshot.quotes.get(leader.ticker);
    if (!quote) return [];
    const portrait = portraits.get(leader.name);
    return [{ leader, quote, portrait }];
  });

  const ranked = available
    .map(({ leader, quote, portrait }) => {
      const filingMetrics = annualFilingMetricsByTicker[leader.ticker];
      return {
        id: leader.id,
        name: leader.name,
        role: leader.role,
        company: leader.company,
        ticker: leader.ticker,
        sector: leader.sector,
        country: leader.country,
        marketValueCreatedUsdBn: null,
        annualPayrollUsdBn: filingMetrics?.payroll?.valueUsdBn ?? null,
        annualPayrollEvidence: filingMetrics?.payroll ?? null,
        annualTaxesUsdBn: filingMetrics?.taxes?.valueUsdBn ?? null,
        annualTaxesEvidence: filingMetrics?.taxes ?? null,
        companyEmployees: employeeCountsByTicker[leader.ticker]?.count ?? null,
        companyEmployeesAsOf: employeeCountsByTicker[leader.ticker]?.asOf ?? null,
        companyEmployeesSourceUrl:
          employeeCountsByTicker[leader.ticker]?.sourceUrl ?? null,
        companyEmployeesApproximate:
          employeeCountsByTicker[leader.ticker]?.approximate ?? false,
        ecosystemInvestmentUsdBn: null,
        annualPhilanthropyUsdBn: null,
        annualProductivityValueUsdBn: null,
        downstreamBusinessValueUsdBn: null,
        marketCapUsdBn: quote.marketCapUsdBn,
        dailyChangePct: quote.dailyChangePct,
        evidenceLabel:
          "CNBC live market quote. Filing-based compensation and tax figures, when available, are shown with their fiscal year and direct filing citation.",
        sourceUrl: leader.sourceUrl,
        quoteAsOf: quote.quoteTime ? new Date(quote.quoteTime).toISOString() : null,
        quoteCurrencyCode: quote.currencyCode,
        fxAsOf: quote.currencyCode === "USD" ? null : snapshot.fxAsOf,
        fxRateLocalPerUsd: quote.fxRateLocalPerUsd,
        fxSourceUrl:
          quote.currencyCode === "USD"
            ? null
            : `https://api.frankfurter.dev/v1/${snapshot.fxAsOf}?base=USD&symbols=${encodeURIComponent(quote.currencyCode)}`,
        portraitUrl: portrait?.portraitUrl ?? null,
        portraitSourceUrl: portrait?.portraitSourceUrl ?? null,
        portraitAttribution: portrait?.portraitAttribution ?? null,
        quoteTime: quote.quoteTime,
      };
    })
    .sort((a, b) => b.marketCapUsdBn - a.marketCapUsdBn);

  const quoteRows: RankedQuote[] = ranked.map(
    ({
      id,
      ticker,
      marketCapUsdBn,
      dailyChangePct,
      quoteAsOf,
      quoteCurrencyCode,
      fxRateLocalPerUsd,
    }) => ({
      id,
      ticker,
      marketCapUsdBn,
      dailyChangePct,
      quoteAsOf,
      quoteCurrencyCode,
      fxRateLocalPerUsd,
    }),
  );
  let historyByLeader = new Map<string, LeaderHistory>();
  let historyAvailable = true;
  let historyError: unknown;
  try {
    await storeQuoteSnapshot(quoteRows, snapshot.fetchedAt);
    historyByLeader = await loadLeaderHistory(quoteRows, snapshot.fetchedAt);
  } catch (error) {
    historyAvailable = false;
    historyError = error;
  }

  const mostRecentQuoteTime = Math.max(...ranked.map((leader) => leader.quoteTime));
  const quoteAgeMs = mostRecentQuoteTime
    ? Date.now() - mostRecentQuoteTime
    : Number.POSITIVE_INFINITY;
  const liveQuotes = [...snapshot.quotes.values()].filter((quote) => quote.realTime).length;
  const marketStatus =
    liveQuotes > 0 && quoteAgeMs < 5 * 60_000
      ? `Recent market quotes · ${liveQuotes} marked real-time; exchange delays may apply`
      : mostRecentQuoteTime
        ? `Last provider quote ${new Date(mostRecentQuoteTime).toLocaleString("en-US", { timeZone: "UTC", timeZoneName: "short" })}`
        : "Quote time unavailable";

  return {
    ranked: ranked.map((leader, index) => ({
      ...leader,
      rank: index + 1,
      history: historyByLeader.get(leader.id) ?? emptyLeaderHistory(),
    })),
    updatedAt: snapshot.fetchedAt,
    marketStatus,
    sectors: [...new Set(leaders.map((leader) => leader.sector))].sort(),
    availableQuotes: snapshot.quotes.size,
    availablePortraits: portraits.size,
    historyAvailable,
    historyError,
  };
}

router.get("/impact/leaderboard", async (req, res): Promise<void> => {
  const query = GetImpactLeaderboardQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  try {
    const data = await buildLeaderboard();
    if (!data.historyAvailable) {
      req.log.warn(
        {
          error:
            data.historyError instanceof Error
              ? data.historyError.message
              : "Unknown history storage error",
        },
        "Historical quote snapshot storage or lookup is unavailable",
      );
    }
    const search = query.data.search?.trim().toLowerCase();
    const sector = query.data.sector;
    const rows = [...data.ranked];
    const filtered = rows.filter((leader) => {
      const matchesSearch =
        !search ||
        `${leader.name} ${leader.company} ${leader.sector}`
          .toLowerCase()
          .includes(search);
      return matchesSearch && (!sector || sector === "all" || leader.sector === sector);
    });

    res.json(
      GetImpactLeaderboardResponse.parse({
        leaders: filtered,
        sectors: data.sectors,
        updatedAt: data.updatedAt,
        marketStatus: data.marketStatus,
        dataNote:
          `${DATA_NOTE} ${data.availableQuotes} of ${leaders.length} companies returned usable quotes; portraits are available for ${data.availablePortraits} of ${leaders.length} profiles.`,
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Unable to build impact leaderboard");
    res.status(502).json({ error: "Live market quotes are temporarily unavailable." });
  }
});

router.get("/impact/summary", async (req, res): Promise<void> => {
  try {
    const data = await buildLeaderboard();
    if (!data.historyAvailable) {
      req.log.warn(
        {
          error:
            data.historyError instanceof Error
              ? data.historyError.message
              : "Unknown history storage error",
        },
        "Historical quote snapshot storage or lookup is unavailable",
      );
    }
    res.json(
      GetImpactSummaryResponse.parse({
        peopleTracked: data.ranked.length,
        totalMarketCapUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.marketCapUsdBn,
          0,
        ),
        totalMarketValueCreatedUsdBn: null,
        annualPayrollUsdBn: null,
        annualTaxesUsdBn: null,
        ecosystemInvestmentUsdBn: null,
        annualPhilanthropyUsdBn: null,
        annualProductivityValueUsdBn: null,
        downstreamBusinessValueUsdBn: null,
        companyEmployees: null,
        updatedAt: data.updatedAt,
        marketStatus: data.marketStatus,
        dataNote: DATA_NOTE,
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Unable to build impact summary");
    res.status(502).json({ error: "Live market quotes are temporarily unavailable." });
  }
});

export default router;
