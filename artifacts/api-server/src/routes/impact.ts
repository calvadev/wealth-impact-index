import { Router, type IRouter } from "express";
import {
  GetImpactLeaderboardQueryParams,
  GetImpactLeaderboardResponse,
  GetImpactSummaryResponse,
} from "@workspace/api-zod";
import { additionalLeaders } from "../lib/impact-data";
import { getImpactPortraits } from "../lib/impact-portraits";

const router: IRouter = Router();

const DATA_NOTE =
  "Market capitalization and daily movement are refreshed from CNBC about every 60 seconds; exchange delays may apply. Non-USD market caps are converted using the latest daily ECB reference rates from Frankfurter. Market value created is current capitalization minus an illustrative company-specific historical baseline; baseline periods vary. Payroll, tax, workforce, and ecosystem figures are illustrative annual estimates for this prototype, not audited data. The score is log-scaled within this cohort: 35% market value created, 25% payroll, 20% taxes, and 20% ecosystem investment. Company-level outcomes are attributed to one leader for comparison and should not be read as proof of individual causation. Portraits are linked to their Wikimedia Commons file pages, which list creators and licenses.";

type LeaderInput = {
  id: string;
  name: string;
  role: string;
  company: string;
  ticker: string;
  sector: string;
  country: string;
  sharesOutstandingBn?: number;
  baselineMarketCapUsdBn: number;
  annualPayrollUsdBn: number;
  annualTaxesUsdBn: number;
    companyEmployees: number;
  ecosystemInvestmentUsdBn: number;
  sourceUrl: string;
  wikipediaTitle?: string;
};

type Quote = {
  quoteTime: number;
  marketCapUsdBn: number;
  dailyChangePct: number;
  realTime: boolean;
  currencyCode: string;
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
    sharesOutstandingBn: 10.6,
    baselineMarketCapUsdBn: 0.44,
    annualPayrollUsdBn: 100,
    annualTaxesUsdBn: 8,
    companyEmployees: 1_525_000,
    ecosystemInvestmentUsdBn: 45,
    sourceUrl: "https://ir.aboutamazon.com/annual-reports-and-proxies/default.aspx",
  },
  {
    id: "jensen-huang",
    name: "Jensen Huang",
    role: "Co-founder, President & CEO",
    company: "NVIDIA",
    ticker: "NVDA",
    sector: "Semiconductors",
    country: "United States",
    sharesOutstandingBn: 24.4,
    baselineMarketCapUsdBn: 1.2,
    annualPayrollUsdBn: 8,
    annualTaxesUsdBn: 5,
    companyEmployees: 36_000,
    ecosystemInvestmentUsdBn: 40,
    sourceUrl: "https://investor.nvidia.com/financial-info/annual-reports-and-proxies/default.aspx",
  },
  {
    id: "tim-cook",
    name: "Tim Cook",
    role: "CEO",
    company: "Apple",
    ticker: "AAPL",
    sector: "Consumer technology",
    country: "United States",
    sharesOutstandingBn: 15,
    baselineMarketCapUsdBn: 350,
    annualPayrollUsdBn: 25,
    annualTaxesUsdBn: 20,
    companyEmployees: 164_000,
    ecosystemInvestmentUsdBn: 50,
    sourceUrl: "https://investor.apple.com/sec-filings/default.aspx",
  },
  {
    id: "satya-nadella",
    name: "Satya Nadella",
    role: "Chairman & CEO",
    company: "Microsoft",
    ticker: "MSFT",
    sector: "Enterprise technology",
    country: "United States",
    sharesOutstandingBn: 7.4,
    baselineMarketCapUsdBn: 340,
    annualPayrollUsdBn: 40,
    annualTaxesUsdBn: 17,
    companyEmployees: 228_000,
    ecosystemInvestmentUsdBn: 80,
    sourceUrl: "https://www.microsoft.com/en-us/Investor/sec-filings.aspx",
  },
  {
    id: "larry-page",
    name: "Larry Page",
    role: "Co-founder",
    company: "Alphabet",
    ticker: "GOOGL",
    sector: "Internet & AI",
    country: "United States",
    sharesOutstandingBn: 12.1,
    baselineMarketCapUsdBn: 23,
    annualPayrollUsdBn: 33,
    annualTaxesUsdBn: 20,
    companyEmployees: 183_000,
    ecosystemInvestmentUsdBn: 90,
    sourceUrl: "https://abc.xyz/investor/",
  },
  {
    id: "mark-zuckerberg",
    name: "Mark Zuckerberg",
    role: "Founder, Chairman & CEO",
    company: "Meta",
    ticker: "META",
    sector: "Internet & AI",
    country: "United States",
    sharesOutstandingBn: 2.5,
    baselineMarketCapUsdBn: 100,
    annualPayrollUsdBn: 14,
    annualTaxesUsdBn: 10,
    companyEmployees: 75_000,
    ecosystemInvestmentUsdBn: 45,
    sourceUrl: "https://investor.fb.com/financials/default.aspx",
  },
  {
    id: "lisa-su",
    name: "Lisa Su",
    role: "Chair & CEO",
    company: "AMD",
    ticker: "AMD",
    sector: "Semiconductors",
    country: "United States",
    sharesOutstandingBn: 1.62,
    baselineMarketCapUsdBn: 2.5,
    annualPayrollUsdBn: 7,
    annualTaxesUsdBn: 1,
    companyEmployees: 28_000,
    ecosystemInvestmentUsdBn: 20,
    sourceUrl: "https://ir.amd.com/financial-information/annual-reports-and-proxies",
  },
  {
    id: "elon-musk",
    name: "Elon Musk",
    role: "CEO",
    company: "Tesla",
    ticker: "TSLA",
    sector: "Automotive & energy",
    country: "United States",
    sharesOutstandingBn: 3.2,
    baselineMarketCapUsdBn: 1.7,
    annualPayrollUsdBn: 14,
    annualTaxesUsdBn: 1,
    companyEmployees: 125_000,
    ecosystemInvestmentUsdBn: 15,
    sourceUrl: "https://ir.tesla.com/#quarterly-disclosure",
  },
  {
    id: "dara-khosrowshahi",
    name: "Dara Khosrowshahi",
    role: "CEO",
    company: "Uber",
    ticker: "UBER",
    sector: "Mobility & delivery",
    country: "United States",
    sharesOutstandingBn: 2.1,
    baselineMarketCapUsdBn: 70,
    annualPayrollUsdBn: 5,
    annualTaxesUsdBn: 3,
    companyEmployees: 32_000,
    ecosystemInvestmentUsdBn: 18,
    sourceUrl: "https://investor.uber.com/financials/default.aspx",
  },
  {
    id: "brian-chesky",
    name: "Brian Chesky",
    role: "Co-founder & CEO",
    company: "Airbnb",
    ticker: "ABNB",
    sector: "Travel & hospitality",
    country: "United States",
    sharesOutstandingBn: 0.43,
    baselineMarketCapUsdBn: 47,
    annualPayrollUsdBn: 0.8,
    annualTaxesUsdBn: 0.5,
    companyEmployees: 7_300,
    ecosystemInvestmentUsdBn: 5,
    sourceUrl: "https://investors.airbnb.com/financials/default.aspx",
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
    cachedFxSnapshot = { date: payload.date, fetchedAt: Date.now(), rates };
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

function scoreComponent(value: number, maximum: number): number {
  if (maximum <= 0) return 0;
  return (Math.log1p(Math.max(0, value)) / Math.log1p(maximum)) * 100;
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
    const marketCapUsdBn = quote.marketCapUsdBn;
    const marketValueCreatedUsdBn = Math.max(
      0,
      marketCapUsdBn - leader.baselineMarketCapUsdBn,
    );
    const portrait = portraits.get(leader.name);
    return [{ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn, portrait }];
  });
  const maxMarketValue = Math.max(...available.map((row) => row.marketValueCreatedUsdBn));
  const maxPayroll = Math.max(...available.map((row) => row.leader.annualPayrollUsdBn));
  const maxTaxes = Math.max(...available.map((row) => row.leader.annualTaxesUsdBn));
  const maxEcosystem = Math.max(
    ...available.map((row) => row.leader.ecosystemInvestmentUsdBn),
  );

  const ranked = available
    .map(({ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn, portrait }) => ({
      id: leader.id,
      name: leader.name,
      role: leader.role,
      company: leader.company,
      ticker: leader.ticker,
      sector: leader.sector,
      country: leader.country,
      impactScore:
        0.35 * scoreComponent(marketValueCreatedUsdBn, maxMarketValue) +
        0.25 * scoreComponent(leader.annualPayrollUsdBn, maxPayroll) +
        0.2 * scoreComponent(leader.annualTaxesUsdBn, maxTaxes) +
        0.2 * scoreComponent(leader.ecosystemInvestmentUsdBn, maxEcosystem),
      marketValueCreatedUsdBn,
      annualPayrollUsdBn: leader.annualPayrollUsdBn,
      annualTaxesUsdBn: leader.annualTaxesUsdBn,
      companyEmployees: leader.companyEmployees,
      ecosystemInvestmentUsdBn: leader.ecosystemInvestmentUsdBn,
      marketCapUsdBn,
      dailyChangePct: quote.dailyChangePct,
      evidenceLabel: "Illustrative estimate · verify source data",
      sourceUrl: leader.sourceUrl,
      portraitUrl: portrait?.portraitUrl ?? null,
      portraitSourceUrl: portrait?.portraitSourceUrl ?? null,
      portraitAttribution: portrait?.portraitAttribution ?? null,
      quoteTime: quote.quoteTime,
    }))
    .sort((a, b) => b.impactScore - a.impactScore);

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
    ranked,
    updatedAt: snapshot.fetchedAt,
    marketStatus,
    sectors: [...new Set(leaders.map((leader) => leader.sector))].sort(),
    availableQuotes: snapshot.quotes.size,
    availablePortraits: portraits.size,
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
    const search = query.data.search?.trim().toLowerCase();
    const sector = query.data.sector;
    const rows = [...data.ranked];
    if (query.data.sort === "market-value") {
      rows.sort((a, b) => b.marketValueCreatedUsdBn - a.marketValueCreatedUsdBn);
    } else if (query.data.sort === "workforce") {
      rows.sort((a, b) => b.companyEmployees - a.companyEmployees);
    } else if (query.data.sort === "taxes") {
      rows.sort((a, b) => b.annualTaxesUsdBn - a.annualTaxesUsdBn);
    }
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
        leaders: filtered.map((leader, index) => ({ ...leader, rank: index + 1 })),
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
    res.json(
      GetImpactSummaryResponse.parse({
        peopleTracked: data.ranked.length,
        totalMarketValueCreatedUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.marketValueCreatedUsdBn,
          0,
        ),
        annualPayrollUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.annualPayrollUsdBn,
          0,
        ),
        annualTaxesUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.annualTaxesUsdBn,
          0,
        ),
        companyEmployees: data.ranked.reduce(
          (sum, leader) => sum + leader.companyEmployees,
          0,
        ),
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
