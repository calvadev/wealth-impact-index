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
  "Market capitalization and daily movement are refreshed from CNBC about every 60 seconds; exchange delays may apply. Non-USD market caps are converted using the latest daily ECB reference rates from Frankfurter. The score is log-scaled within this cohort: 25% market value created, 20% downstream business value, 15% annual productivity value, and 10% each for payroll, taxes, philanthropy, and ecosystem investment. Payroll, tax, workforce, ecosystem, and historical baseline figures are illustrative and not audited. New impact measures are modeled company-level proxies: philanthropy is 0.5% of estimated annual payroll, productivity value is 4–25% of payroll by sector, and downstream business value is 0.3–2.5× ecosystem investment by sector. They are not measured gifts, observed hours saved, or proof that specific businesses were caused by a product; philanthropy is not personal giving. Portraits link to Wikimedia Commons file pages with creator and license details.";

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

const SCORE_WEIGHTS = {
  marketValue: 0.25,
  downstreamBusiness: 0.2,
  productivity: 0.15,
  payroll: 0.1,
  taxes: 0.1,
  philanthropy: 0.1,
  ecosystem: 0.1,
};

const PRODUCTIVITY_RATE_BY_SECTOR: Record<string, number> = {
  "Enterprise technology": 0.25,
  "Internet & AI": 0.25,
  "Semiconductors": 0.18,
  "Commerce & logistics": 0.18,
  "Consumer technology": 0.15,
  "Industrial technology": 0.15,
  "Media & technology": 0.15,
  "Finance & payments": 0.12,
  "Healthcare & life sciences": 0.1,
  "Finance & banking": 0.1,
  "Finance & investment": 0.1,
  "Mobility & delivery": 0.1,
  "Automotive & energy": 0.08,
  "Media & entertainment": 0.08,
  "Media & communications": 0.08,
  "Transport & logistics": 0.07,
  "Travel & hospitality": 0.06,
  "Retail & commerce": 0.06,
  "Consumer goods": 0.05,
  "Energy": 0.05,
  "Energy & infrastructure": 0.08,
  "Materials & mining": 0.04,
  "Food & hospitality": 0.04,
};

const DOWNSTREAM_VALUE_MULTIPLIER_BY_SECTOR: Record<string, number> = {
  "Commerce & logistics": 2.5,
  "Enterprise technology": 2,
  "Internet & AI": 1.5,
  "Semiconductors": 1.2,
  "Mobility & delivery": 1.2,
  "Consumer technology": 1,
  "Finance & payments": 1,
  "Healthcare & life sciences": 1,
  "Media & communications": 1,
  "Media & technology": 1.2,
  "Finance & banking": 0.8,
  "Finance & investment": 0.8,
  "Retail & commerce": 0.8,
  "Media & entertainment": 0.8,
  "Transport & logistics": 0.8,
  "Industrial technology": 0.7,
  "Automotive & energy": 0.6,
  "Energy & infrastructure": 0.6,
  "Energy": 0.5,
  "Travel & hospitality": 0.5,
  "Materials & mining": 0.4,
  "Consumer goods": 0.4,
  "Food & hospitality": 0.3,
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

function estimateAdditionalImpact(leader: LeaderInput) {
  const productivityRate = PRODUCTIVITY_RATE_BY_SECTOR[leader.sector] ?? 0.08;
  const downstreamMultiplier =
    DOWNSTREAM_VALUE_MULTIPLIER_BY_SECTOR[leader.sector] ?? 0.8;

  return {
    annualPhilanthropyUsdBn: leader.annualPayrollUsdBn * 0.005,
    annualProductivityValueUsdBn:
      leader.annualPayrollUsdBn * productivityRate,
    downstreamBusinessValueUsdBn:
      leader.ecosystemInvestmentUsdBn * downstreamMultiplier,
  };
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
    const modeledImpact = estimateAdditionalImpact(leader);
    return [{ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn, portrait, modeledImpact }];
  });
  const maxMarketValue = Math.max(...available.map((row) => row.marketValueCreatedUsdBn));
  const maxPayroll = Math.max(...available.map((row) => row.leader.annualPayrollUsdBn));
  const maxTaxes = Math.max(...available.map((row) => row.leader.annualTaxesUsdBn));
  const maxEcosystem = Math.max(
    ...available.map((row) => row.leader.ecosystemInvestmentUsdBn),
  );
  const maxPhilanthropy = Math.max(
    ...available.map((row) => row.modeledImpact.annualPhilanthropyUsdBn),
  );
  const maxProductivity = Math.max(
    ...available.map((row) => row.modeledImpact.annualProductivityValueUsdBn),
  );
  const maxDownstreamBusinessValue = Math.max(
    ...available.map((row) => row.modeledImpact.downstreamBusinessValueUsdBn),
  );

  const ranked = available
    .map(({ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn, portrait, modeledImpact }) => ({
      id: leader.id,
      name: leader.name,
      role: leader.role,
      company: leader.company,
      ticker: leader.ticker,
      sector: leader.sector,
      country: leader.country,
      impactScore:
        SCORE_WEIGHTS.marketValue * scoreComponent(marketValueCreatedUsdBn, maxMarketValue) +
        SCORE_WEIGHTS.downstreamBusiness *
          scoreComponent(modeledImpact.downstreamBusinessValueUsdBn, maxDownstreamBusinessValue) +
        SCORE_WEIGHTS.productivity *
          scoreComponent(modeledImpact.annualProductivityValueUsdBn, maxProductivity) +
        SCORE_WEIGHTS.payroll * scoreComponent(leader.annualPayrollUsdBn, maxPayroll) +
        SCORE_WEIGHTS.taxes * scoreComponent(leader.annualTaxesUsdBn, maxTaxes) +
        SCORE_WEIGHTS.philanthropy *
          scoreComponent(modeledImpact.annualPhilanthropyUsdBn, maxPhilanthropy) +
        SCORE_WEIGHTS.ecosystem *
          scoreComponent(leader.ecosystemInvestmentUsdBn, maxEcosystem),
      marketValueCreatedUsdBn,
      annualPayrollUsdBn: leader.annualPayrollUsdBn,
      annualTaxesUsdBn: leader.annualTaxesUsdBn,
      companyEmployees: leader.companyEmployees,
      ecosystemInvestmentUsdBn: leader.ecosystemInvestmentUsdBn,
      ...modeledImpact,
      marketCapUsdBn,
      dailyChangePct: quote.dailyChangePct,
      evidenceLabel: "Live quote + modeled estimates · not audited",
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
    } else if (query.data.sort === "philanthropy") {
      rows.sort((a, b) => b.annualPhilanthropyUsdBn - a.annualPhilanthropyUsdBn);
    } else if (query.data.sort === "productivity") {
      rows.sort((a, b) => b.annualProductivityValueUsdBn - a.annualProductivityValueUsdBn);
    } else if (query.data.sort === "downstream-business") {
      rows.sort((a, b) => b.downstreamBusinessValueUsdBn - a.downstreamBusinessValueUsdBn);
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
        annualPhilanthropyUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.annualPhilanthropyUsdBn,
          0,
        ),
        annualProductivityValueUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.annualProductivityValueUsdBn,
          0,
        ),
        downstreamBusinessValueUsdBn: data.ranked.reduce(
          (sum, leader) => sum + leader.downstreamBusinessValueUsdBn,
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
