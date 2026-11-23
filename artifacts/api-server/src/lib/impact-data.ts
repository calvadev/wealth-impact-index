export type LeaderInput = {
  id: string;
  name: string;
  role: string;
  company: string;
  ticker: string;
  sector: string;
  country: string;
  sourceUrl: string;
  wikipediaTitle?: string;
};

export type EmployeeCountEvidence = {
  count: number;
  asOf: string;
  sourceUrl: string;
  approximate: boolean;
};

export type AnnualFilingEvidence = {
  reportedAmount: number;
  reportedUnit: string;
  reportedCurrencyCode: string;
  valueUsdBn: number;
  fiscalYear: string;
  fiscalYearEnd: string;
  sourceLineItem: string;
  sourceUrl: string;
};

export type AnnualFilingMetrics = {
  payroll: AnnualFilingEvidence | null;
  taxes: AnnualFilingEvidence | null;
};

const jpm2025FilingUrl =
  "https://www.sec.gov/Archives/edgar/data/19617/000162828026008131/jpm-20251231.htm";
const goldman2025FilingUrl =
  "https://www.sec.gov/Archives/edgar/data/886982/000088698226000091/gs-20251231.htm";

function usdMillionsEvidence(
  reportedAmount: number,
  fiscalYear: string,
  fiscalYearEnd: string,
  sourceLineItem: string,
  sourceUrl: string,
): AnnualFilingEvidence {
  return {
    reportedAmount,
    reportedUnit: "USD millions",
    reportedCurrencyCode: "USD",
    valueUsdBn: reportedAmount / 1_000,
    fiscalYear,
    fiscalYearEnd,
    sourceLineItem,
    sourceUrl,
  };
}

// Values are reported in USD millions and converted to USD billions by dividing
// by 1,000. Payroll entries preserve the company's actual compensation line
// label; they are filing-reported compensation measures, not standardized wages.
export const annualFilingMetricsByTicker: Partial<
  Record<string, AnnualFilingMetrics>
> = {
  JPM: {
    payroll: usdMillionsEvidence(
      54_487,
      "FY2025",
      "2025-12-31",
      "Compensation expense",
      jpm2025FilingUrl,
    ),
    taxes: usdMillionsEvidence(
      15_547,
      "FY2025",
      "2025-12-31",
      "Income tax expense",
      jpm2025FilingUrl,
    ),
  },
  GS: {
    payroll: usdMillionsEvidence(
      18_906,
      "FY2025",
      "2025-12-31",
      "Compensation and benefits",
      goldman2025FilingUrl,
    ),
    taxes: usdMillionsEvidence(
      4_676,
      "FY2025",
      "2025-12-31",
      "Provision for taxes",
      goldman2025FilingUrl,
    ),
  },
};

// These are company-reported workforce counts from SEC filings. Counts remain
// absent for companies without a reviewed, directly linked filing value.
export const employeeCountsByTicker: Partial<
  Record<string, EmployeeCountEvidence>
> = {
  AMZN: {
    count: 1_576_000,
    asOf: "2025-12-31",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/1018724/000101872426000004/amzn-20251231.htm",
    approximate: true,
  },
  NVDA: {
    count: 42_000,
    asOf: "2026-01-25",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm",
    approximate: true,
  },
  MSFT: {
    count: 228_000,
    asOf: "2025-06-30",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/789019/000095017025100235/msft-20250630.htm",
    approximate: true,
  },
  META: {
    count: 78_865,
    asOf: "2025-12-31",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/1326801/000162828026003942/meta-20251231.htm",
    approximate: false,
  },
  UBER: {
    count: 34_000,
    asOf: "2025-12-31",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/1543151/000154315126000015/uber-20251231.htm",
    approximate: true,
  },
  ORCL: {
    count: 141_000,
    asOf: "2026-05-31",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/1341439/000119312526277521/orcl-20260531.htm",
    approximate: true,
  },
  ADBE: {
    count: 31_360,
    asOf: "2025-11-28",
    sourceUrl:
      "https://www.sec.gov/Archives/edgar/data/796343/000079634326000003/adbe-20251128.htm",
    approximate: false,
  },
};

const leaderRows = [
  "Larry Ellison|Co-founder & CTO|Oracle|ORCL|Enterprise technology|United States",
  "Warren Buffett|Chairman|Berkshire Hathaway|BRK.B|Finance & investment|United States",
  "Doug McMillon|President & CEO|Walmart|WMT|Retail & commerce|United States",
  "Jamie Dimon|Chairman & CEO|JPMorgan Chase|JPM|Finance & banking|United States",
  "Darren Woods|Chairman & CEO|ExxonMobil|XOM|Energy|United States",
  "Michael Miebach|CEO|Mastercard|MA|Finance & payments|United States",
  "Shantanu Narayen|Chair & CEO|Adobe|ADBE|Enterprise technology|United States",
  "Marc Benioff|Chair, CEO & co-founder|Salesforce|CRM|Enterprise technology|United States",
  "Ted Sarandos|Co-CEO|Netflix|NFLX|Media & entertainment|United States",
  "Brian Roberts|Chairman & CEO|Comcast|CMCSA|Media & communications|United States",
  "Robert Davis|Chairman & CEO|Merck|MRK|Healthcare & life sciences|United States",
  "Albert Bourla|Chairman & CEO|Pfizer|PFE|Healthcare & life sciences|United States",
  "Chris Kempczinski|Chairman & CEO|McDonald's|MCD|Food & hospitality|United States",
  "Cristiano Amon|President & CEO|Qualcomm|QCOM|Semiconductors|United States",
  "Chuck Robbins|Chair & CEO|Cisco|CSCO|Enterprise technology|United States",
  "Arvind Krishna|Chairman & CEO|IBM|IBM|Enterprise technology|United States",
  "George Kurtz|Co-founder & CEO|CrowdStrike|CRWD|Enterprise technology|United States",
  "Rene Haas|CEO|Arm|ARM|Semiconductors|United States",
  "Lip-Bu Tan|CEO|Intel|INTC|Semiconductors|United States",
  "David Solomon|Chairman & CEO|Goldman Sachs|GS|Finance & banking|United States",
  "Larry Fink|Chairman & CEO|BlackRock|BLK|Finance & investment|United States",
  "Raj Subramaniam|President & CEO|FedEx|FDX|Transport & logistics|United States",
  "Josh D'Amaro|CEO|Disney|DIS|Media & entertainment|United States",
  "Mike Sievert|President & CEO|T-Mobile US|TMUS|Media & communications|United States",
  "Tobias Lütke|Founder & CEO|Shopify|SHOP|Commerce & logistics|Canada",
  "Marcos Galperin|Founder & Executive Chair|MercadoLibre|MELI|Commerce & logistics|Argentina",
  "C. C. Wei|Chairman & CEO|TSMC|TSM|Semiconductors|Taiwan",
  "Koji Sato|President & CEO|Toyota|TM|Automotive & energy|Japan",
  "Hiroki Totoki|President & CEO|Sony|SONY|Media & technology|Japan",
  "Christian Klein|CEO|SAP|SAP|Enterprise technology|Germany",
  "Christophe Fouquet|President & CEO|ASML|ASML|Semiconductors|Netherlands",
  "Mike Doustdar|President & CEO|Novo Nordisk|NVO|Healthcare & life sciences|Denmark",
  "Bernard Arnault|Chairman & CEO|LVMH|LVMUY|Consumer goods|France",
  "Wael Sawan|CEO|Shell|SHEL|Energy|United Kingdom",
  "Patrick Pouyanné|Chairman & CEO|TotalEnergies|TTE|Energy|France",
  "Roland Busch|President & CEO|Siemens|SIEGY|Industrial technology|Germany",
  "Julie Sweet|Chair & CEO|Accenture|ACN|Enterprise technology|Ireland",
  "Mike Henry|CEO|BHP|BHP|Materials & mining|Australia",
  "Jane Fraser|Chair & CEO|Citigroup|C|Finance & banking|United States",
  "Brian Moynihan|Chairman & CEO|Bank of America|BAC|Finance & banking|United States",
  "Charlie Scharf|CEO|Wells Fargo|WFC|Finance & banking|United States",
  "Joaquin Duato|Chairman & CEO|Johnson & Johnson|JNJ|Healthcare & life sciences|United States",
  "Robert Michael|Chair & CEO|AbbVie|ABBV|Healthcare & life sciences|United States",
  "Robert Ford|Chairman & CEO|Abbott Laboratories|ABT|Healthcare & life sciences|United States",
  "Bill McDermott|Chair & CEO|ServiceNow|NOW|Enterprise technology|United States",
  "Sridhar Ramaswamy|CEO|Snowflake|SNOW|Enterprise technology|United States",
  "Mike Cannon-Brookes|Co-founder & CEO|Atlassian|TEAM|Enterprise technology|Australia",
  "Matthew Prince|Co-founder & CEO|Cloudflare|NET|Enterprise technology|United States",
  "Michael Dell|Founder & CEO|Dell Technologies|DELL|Enterprise technology|United States",
  "Carlos Slim|Founder & Chairman|América Móvil|AMX|Media & communications|Mexico",
  "Jack Dorsey|Co-founder & Executive Chair|Block|XYZ|Finance & payments|United States",
  "Meg Whitman|Former CEO|HP|HPQ|Enterprise technology|United States",
  "John Stankey|Chairman & CEO|AT&T|T|Media & communications|United States",
  "Howard Schultz|Founder & former CEO|Starbucks|SBUX|Food & hospitality|United States",
  "Indra Nooyi|Former Chair & CEO|PepsiCo|PEP|Consumer goods|United States",
  "Thomas Peterffy|Founder & Chairman|Interactive Brokers|IBKR|Finance & investment|United States",
  "Nikesh Arora|Chairman & CEO|Palo Alto Networks|PANW|Enterprise technology|United States",
  "Whitney Wolfe Herd|Founder & Executive Chair|Bumble|BMBL|Media & technology|United States",
  "Evan Spiegel|Co-founder & CEO|Snap|SNAP|Media & technology|United States",
  "Shiv Nadar|Founder & Chairman Emeritus|HCLTech|HCLTECH|Enterprise technology|India",
  "Liu Qiangdong|Founder & Chairman|JD.com|JD|Commerce & logistics|China",
  "Hiroshi Mikitani|Founder & CEO|Rakuten|RKUNY|Commerce & logistics|Japan",
  "Daniel Gilbert|Founder & Chairman|Rocket Companies|RKT|Finance & banking|United States",
  "Rupert Murdoch|Executive Chairman|News Corp|NWSA|Media & entertainment|United States",
  "Azim Premji|Founder & Chairman Emeritus|Wipro|WIT|Enterprise technology|India",
  "Gautam Adani|Founder & Chairman|Adani Enterprises|ADDYY|Energy & infrastructure|India",
  "Carlos Tavares|Former CEO|Stellantis|STLA|Automotive & energy|Netherlands",
  "Mary Barra|Chair & CEO|General Motors|GM|Automotive & energy|United States",
  "Dhanin Chearavanont|Senior Chairman|CP All|CPALL|Retail & commerce|Thailand",
  "Lakshmi Mittal|Executive Chairman|ArcelorMittal|MT|Materials & mining|Luxembourg",
  "Anil Agarwal|Founder & Chairman|Vedanta|VEDL|Materials & mining|India",
  "Uday Kotak|Founder & Director|Kotak Mahindra Bank|KOTAKBANK|Finance & banking|India",
  "Ma Huateng|Co-founder & CEO|Tencent|0700.HK|Media & technology|China",
  "Micky Arison|Chairman|Carnival Corporation|CCL|Travel & hospitality|United States",
  "David Neeleman|Founder|JetBlue|JBLU|Travel & hospitality|United States",
  "Ralph Lauren|Founder & Executive Chairman|Ralph Lauren|RL|Consumer goods|United States",
  "Michael Kors|Founder & Creative Director|Capri Holdings|CPRI|Consumer goods|United States",
  "John Schnatter|Founder|Papa Johns|PZZA|Food & hospitality|United States",
  "David Novak|Former CEO & Chairman|Yum! Brands|YUM|Food & hospitality|United States",
  "David M. Cote|Former Chair & CEO|Honeywell|HON|Industrial technology|United States",
  "David Abney|Former Chairman & CEO|UPS|UPS|Transport & logistics|United States",
  "Daniel Ek|Co-founder & Executive Chair|Spotify|SPOT|Media & entertainment|Sweden",
  "Jack Ma|Founder|Alibaba|BABA|Commerce & logistics|China",
  "Mark Fields|Former President & CEO|Ford Motor Company|F|Automotive & energy|United States",
  "Jeff Immelt|Former Chair & CEO|GE|GE|Industrial technology|United States",
  "N. R. Narayana Murthy|Co-founder & Chairman Emeritus|Infosys|INFY|Enterprise technology|India",
  "David Duffield|Founder & former CEO|Workday|WDAY|Enterprise technology|United States",
  "Peter Thiel|Co-founder & Chairman|Palantir|PLTR|Enterprise technology|United States",
  "Brian Armstrong|Co-founder & CEO|Coinbase|COIN|Finance & payments|United States",
  "Tony Xu|Co-founder & CEO|DoorDash|DASH|Mobility & delivery|United States",
].map((row) => {
  const [name, role, company, ticker, sector, country] = row.split("|");
  const id = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return {
    id,
    name,
    role,
    company,
    ticker,
    sector,
    country,
    sourceUrl: `https://www.cnbc.com/quotes/${encodeURIComponent(ticker)}`,
    wikipediaTitle: name,
  };
});

export const additionalLeaders: LeaderInput[] = leaderRows;
