import { Router, type IRouter } from "express";
import {
  GetImpactLeaderboardQueryParams,
  GetImpactLeaderboardResponse,
  GetImpactSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DATA_NOTE =
  "Market prices are quote-derived estimates refreshed about every 60 seconds; exchange delays may apply. Market capitalization uses an approximate shares-outstanding figure. Market value created is current capitalization minus an illustrative company-specific historical baseline; baseline periods vary. Payroll, tax, workforce, and ecosystem figures are illustrative annual estimates for this prototype, not audited data. The score is log-scaled within this cohort: 35% market value created, 25% payroll, 20% taxes, and 20% ecosystem investment. Company-level outcomes are attributed to one leader for comparison and should not be read as proof of individual causation.";

type LeaderInput = {
  id: string;
  name: string;
  role: string;
  company: string;
  ticker: string;
  sector: string;
  country: string;
  sharesOutstandingBn: number;
  baselineMarketCapUsdBn: number;
  annualPayrollUsdBn: number;
  annualTaxesUsdBn: number;
    companyEmployees: number;
  ecosystemInvestmentUsdBn: number;
  sourceUrl: string;
};

type Quote = {
  price: number;
  previousClose: number;
  quoteTime: number;
};

type QuoteSnapshot = {
  quotes: Map<string, Quote>;
  fetchedAt: string;
};

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketTime?: number;
      };
    }>;
  };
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
];

let cachedSnapshot: QuoteSnapshot | undefined;
let inFlightSnapshot: Promise<QuoteSnapshot> | undefined;
const CACHE_TTL_MS = 60_000;

async function fetchQuote(ticker: string): Promise<Quote> {
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}`,
  );
  url.searchParams.set("range", "1d");
  url.searchParams.set("interval", "1m");

  const response = await fetch(url, {
    headers: { "User-Agent": "ImpactIndex/1.0 (public market quote display)" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    throw new Error(`Quote provider returned ${response.status} for ${ticker}`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  const meta = payload.chart?.result?.[0]?.meta;
  const price = meta?.regularMarketPrice;
  const previousClose = meta?.chartPreviousClose ?? meta?.previousClose;
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    typeof previousClose !== "number" ||
    !Number.isFinite(previousClose)
  ) {
    throw new Error(`Quote provider returned no usable price for ${ticker}`);
  }

  return {
    price,
    previousClose,
    quoteTime: meta?.regularMarketTime ?? 0,
  };
}

async function getQuoteSnapshot(): Promise<QuoteSnapshot> {
  if (cachedSnapshot && Date.now() - Date.parse(cachedSnapshot.fetchedAt) < CACHE_TTL_MS) {
    return cachedSnapshot;
  }
  if (inFlightSnapshot) return inFlightSnapshot;

  inFlightSnapshot = (async () => {
    const results = await Promise.allSettled(
      leaders.map(async ({ ticker }) => [ticker, await fetchQuote(ticker)] as const),
    );
    const quotes = new Map<string, Quote>();
    for (const result of results) {
      if (result.status === "fulfilled") {
        quotes.set(result.value[0], result.value[1]);
      }
    }
    if (quotes.size === 0) {
      throw new Error("The live quote provider did not return any usable prices.");
    }
    const snapshot = { quotes, fetchedAt: new Date().toISOString() };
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
  const available = leaders.flatMap((leader) => {
    const quote = snapshot.quotes.get(leader.ticker);
    if (!quote) return [];
    const marketCapUsdBn = quote.price * leader.sharesOutstandingBn;
    const marketValueCreatedUsdBn = Math.max(
      0,
      marketCapUsdBn - leader.baselineMarketCapUsdBn,
    );
    return [{ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn }];
  });
  const maxMarketValue = Math.max(...available.map((row) => row.marketValueCreatedUsdBn));
  const maxPayroll = Math.max(...available.map((row) => row.leader.annualPayrollUsdBn));
  const maxTaxes = Math.max(...available.map((row) => row.leader.annualTaxesUsdBn));
  const maxEcosystem = Math.max(
    ...available.map((row) => row.leader.ecosystemInvestmentUsdBn),
  );

  const ranked = available
    .map(({ leader, quote, marketCapUsdBn, marketValueCreatedUsdBn }) => ({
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
      dailyChangePct:
        quote.previousClose === 0
          ? 0
          : ((quote.price - quote.previousClose) / quote.previousClose) * 100,
      evidenceLabel: "Illustrative estimate · verify source data",
      sourceUrl: leader.sourceUrl,
      quoteTime: quote.quoteTime,
    }))
    .sort((a, b) => b.impactScore - a.impactScore);

  const mostRecentQuoteTime = Math.max(...ranked.map((leader) => leader.quoteTime));
  const quoteAgeMs = mostRecentQuoteTime
    ? Date.now() - mostRecentQuoteTime * 1000
    : Number.POSITIVE_INFINITY;
  const marketStatus =
    quoteAgeMs < 5 * 60_000
      ? "Recent market quote · exchange delays may apply"
      : mostRecentQuoteTime
        ? `Last provider quote ${new Date(mostRecentQuoteTime * 1000).toLocaleString("en-US", { timeZone: "UTC", timeZoneName: "short" })}`
        : "Quote time unavailable";

  return {
    ranked,
    updatedAt: snapshot.fetchedAt,
    marketStatus,
    sectors: [...new Set(leaders.map((leader) => leader.sector))].sort(),
    availableQuotes: snapshot.quotes.size,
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
          `${DATA_NOTE} ${data.availableQuotes} of ${leaders.length} tracked companies returned usable quotes.`,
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
