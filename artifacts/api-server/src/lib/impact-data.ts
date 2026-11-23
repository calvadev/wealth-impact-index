export type LeaderInput = {
  id: string;
  name: string;
  role: string;
  company: string;
  ticker: string;
  sector: string;
  country: string;
  baselineMarketCapUsdBn: number;
  annualPayrollUsdBn: number;
  annualTaxesUsdBn: number;
  companyEmployees: number;
  ecosystemInvestmentUsdBn: number;
  sourceUrl: string;
  wikipediaTitle: string;
};

// Payroll, tax, headcount, ecosystem, and historical baseline figures are
// illustrative prototype inputs. Quotes and market caps come from CNBC.
const leaderRows = [
  "Larry Ellison|Co-founder & CTO|Oracle|ORCL|Enterprise technology|United States|10|19|4|162000|36",
  "Warren Buffett|Chairman|Berkshire Hathaway|BRK.B|Finance & investment|United States|10|5|1|392000|20",
  "Doug McMillon|President & CEO|Walmart|WMT|Retail & commerce|United States|150|112|7|2100000|30",
  "Jamie Dimon|Chairman & CEO|JPMorgan Chase|JPM|Finance & banking|United States|140|42|13|318000|25",
  "Darren Woods|Chairman & CEO|ExxonMobil|XOM|Energy|United States|180|20|18|61000|28",
  "Michael Miebach|CEO|Mastercard|MA|Finance & payments|United States|90|4|2|35000|10",
  "Shantanu Narayen|Chair & CEO|Adobe|ADBE|Enterprise technology|United States|100|7|1.5|30000|20",
  "Marc Benioff|Chair, CEO & co-founder|Salesforce|CRM|Enterprise technology|United States|50|15|1|76000|30",
  "Ted Sarandos|Co-CEO|Netflix|NFLX|Media & entertainment|United States|20|6|1|14000|20",
  "Brian Roberts|Chairman & CEO|Comcast|CMCSA|Media & communications|United States|100|35|5|180000|20",
  "Robert Davis|Chairman & CEO|Merck|MRK|Healthcare & life sciences|United States|100|7|3|75000|16",
  "Albert Bourla|Chairman & CEO|Pfizer|PFE|Healthcare & life sciences|United States|150|10|3|81000|22",
  "Chris Kempczinski|Chairman & CEO|McDonald's|MCD|Food & hospitality|United States|150|4|2|150000|18",
  "Cristiano Amon|President & CEO|Qualcomm|QCOM|Semiconductors|United States|20|7|2|49000|18",
  "Chuck Robbins|Chair & CEO|Cisco|CSCO|Enterprise technology|United States|120|12|3|90000|30",
  "Arvind Krishna|Chairman & CEO|IBM|IBM|Enterprise technology|United States|130|18|2|290000|24",
  "George Kurtz|Co-founder & CEO|CrowdStrike|CRWD|Enterprise technology|United States|5|2|0.2|10000|8",
  "Rene Haas|CEO|Arm|ARM|Semiconductors|United States|20|2|0.5|8000|10",
  "Lip-Bu Tan|CEO|Intel|INTC|Semiconductors|United States|200|16|1|108000|30",
  "David Solomon|Chairman & CEO|Goldman Sachs|GS|Finance & banking|United States|70|19|3|46000|15",
  "Larry Fink|Chairman & CEO|BlackRock|BLK|Finance & investment|United States|80|8|1.5|22000|30",
  "Raj Subramaniam|President & CEO|FedEx|FDX|Transport & logistics|United States|55|17|1|490000|15",
  "Josh D'Amaro|CEO|Disney|DIS|Media & entertainment|United States|170|20|4|225000|20",
  "Mike Sievert|President & CEO|T-Mobile US|TMUS|Media & communications|United States|35|12|2|70000|15",
  "Tobias Lütke|Founder & CEO|Shopify|SHOP|Commerce & logistics|Canada|10|2|0.2|8000|10",
  "Marcos Galperin|Founder & Executive Chair|MercadoLibre|MELI|Commerce & logistics|Argentina|10|3|0.5|80000|10",
  "C. C. Wei|Chairman & CEO|TSMC|TSM|Semiconductors|Taiwan|100|22|6|83000|65",
  "Koji Sato|President & CEO|Toyota|TM|Automotive & energy|Japan|250|35|10|380000|60",
  "Hiroki Totoki|President & CEO|Sony|SONY|Media & technology|Japan|90|12|3|110000|25",
  "Christian Klein|CEO|SAP|SAP|Enterprise technology|Germany|130|9|2|110000|24",
  "Christophe Fouquet|President & CEO|ASML|ASML|Semiconductors|Netherlands|40|10|5|44000|45",
  "Mike Doustdar|President & CEO|Novo Nordisk|NVO|Healthcare & life sciences|Denmark|80|8|3|68000|25",
  "Bernard Arnault|Chairman & CEO|LVMH|LVMUY|Consumer goods|France|25|30|5|215000|25",
  "Wael Sawan|CEO|Shell|SHEL|Energy|United Kingdom|180|18|16|96000|25",
  "Patrick Pouyanné|Chairman & CEO|TotalEnergies|TTE|Energy|France|100|12|12|100000|20",
  "Roland Busch|President & CEO|Siemens|SIEGY|Industrial technology|Germany|120|20|4|320000|30",
  "Julie Sweet|Chair & CEO|Accenture|ACN|Enterprise technology|Ireland|60|45|4|779000|25",
  "Mike Henry|CEO|BHP|BHP|Materials & mining|Australia|60|12|12|90000|20",
  "Jane Fraser|Chair & CEO|Citigroup|C|Finance & banking|United States|100|25|4|230000|18",
  "Brian Moynihan|Chairman & CEO|Bank of America|BAC|Finance & banking|United States|120|40|6|210000|25",
  "Charlie Scharf|CEO|Wells Fargo|WFC|Finance & banking|United States|100|35|5|215000|20",
  "Joaquin Duato|Chairman & CEO|Johnson & Johnson|JNJ|Healthcare & life sciences|United States|90|18|6|132000|25",
  "Robert Michael|Chair & CEO|AbbVie|ABBV|Healthcare & life sciences|United States|80|8|3|55000|22",
  "Robert Ford|Chairman & CEO|Abbott Laboratories|ABT|Healthcare & life sciences|United States|90|12|3|115000|18",
  "Bill McDermott|Chair & CEO|ServiceNow|NOW|Enterprise technology|United States|10|5|0.5|26000|18",
  "Sridhar Ramaswamy|CEO|Snowflake|SNOW|Enterprise technology|United States|10|2|0.2|9000|12",
  "Mike Cannon-Brookes|Co-founder & CEO|Atlassian|TEAM|Enterprise technology|Australia|10|3|0.3|13000|12",
  "Matthew Prince|Co-founder & CEO|Cloudflare|NET|Enterprise technology|United States|5|2|0.2|4000|10",
  "Michael Dell|Founder & CEO|Dell Technologies|DELL|Enterprise technology|United States|40|15|3|120000|25",
  "Carlos Slim|Founder & Chairman|América Móvil|AMX|Media & communications|Mexico|30|8|3|176000|15",
  "Jack Dorsey|Co-founder & Executive Chair|Block|XYZ|Finance & payments|United States|2|3|0.4|10000|8",
  "Meg Whitman|Former CEO|HP|HPQ|Enterprise technology|United States|30|6|1.5|58000|10",
  "John Stankey|Chairman & CEO|AT&T|T|Media & communications|United States|100|28|5|140000|20",
  "Howard Schultz|Founder & former CEO|Starbucks|SBUX|Food & hospitality|United States|30|15|2|380000|10",
  "Indra Nooyi|Former Chair & CEO|PepsiCo|PEP|Consumer goods|United States|100|25|4|319000|20",
  "Thomas Peterffy|Founder & Chairman|Interactive Brokers|IBKR|Finance & investment|United States|10|0.4|0.2|3000|5",
  "Nikesh Arora|Chairman & CEO|Palo Alto Networks|PANW|Enterprise technology|United States|5|3|1|15000|15",
  "Whitney Wolfe Herd|Founder & Executive Chair|Bumble|BMBL|Media & technology|United States|1|0.3|0.05|1500|0.8",
  "Evan Spiegel|Co-founder & CEO|Snap|SNAP|Media & technology|United States|20|1.5|0.2|5700|5",
  "Shiv Nadar|Founder & Chairman Emeritus|HCLTech|HCLTECH|Enterprise technology|India|20|6|1.5|220000|15",
  "Liu Qiangdong|Founder & Chairman|JD.com|JD|Commerce & logistics|China|30|10|4|500000|20",
  "Hiroshi Mikitani|Founder & CEO|Rakuten|RKUNY|Commerce & logistics|Japan|5|3|0.7|30000|8",
  "Daniel Gilbert|Founder & Chairman|Rocket Companies|RKT|Finance & banking|United States|5|2.5|0.5|14000|5",
  "Rupert Murdoch|Executive Chairman|News Corp|NWSA|Media & entertainment|United States|10|3|0.7|25000|6",
  "Azim Premji|Founder & Chairman Emeritus|Wipro|WIT|Enterprise technology|India|30|6.5|1.5|230000|12",
  "Gautam Adani|Founder & Chairman|Adani Enterprises|ADDYY|Energy & infrastructure|India|5|5|3|50000|15",
  "Carlos Tavares|Former CEO|Stellantis|STLA|Automotive & energy|Netherlands|50|25|6|250000|25",
  "Mary Barra|Chair & CEO|General Motors|GM|Automotive & energy|United States|40|20|2|162000|20",
  "Dhanin Chearavanont|Senior Chairman|CP All|CPALL|Retail & commerce|Thailand|5|4|1|150000|10",
  "Lakshmi Mittal|Executive Chairman|ArcelorMittal|MT|Materials & mining|Luxembourg|20|15|5|125000|15",
  "Anil Agarwal|Founder & Chairman|Vedanta|VEDL|Materials & mining|India|10|8|3|75000|20",
  "Uday Kotak|Founder & Director|Kotak Mahindra Bank|KOTAKBANK|Finance & banking|India|8|2|1|120000|8",
  "Ma Huateng|Co-founder & CEO|Tencent|0700.HK|Media & technology|China|50|20|5|100000|50",
  "Micky Arison|Chairman|Carnival Corporation|CCL|Travel & hospitality|United States|30|5|1|100000|12",
  "David Neeleman|Founder|JetBlue|JBLU|Travel & hospitality|United States|4|3|0.5|24000|5",
  "Ralph Lauren|Founder & Executive Chairman|Ralph Lauren|RL|Consumer goods|United States|5|2|0.5|23000|6",
  "Michael Kors|Founder & Creative Director|Capri Holdings|CPRI|Consumer goods|United States|3|1|0.2|17000|5",
  "John Schnatter|Founder|Papa Johns|PZZA|Food & hospitality|United States|1|0.8|0.1|22000|2",
  "David Novak|Former CEO & Chairman|Yum! Brands|YUM|Food & hospitality|United States|10|4|1|60000|15",
  "David M. Cote|Former Chair & CEO|Honeywell|HON|Industrial technology|United States|15|12|3|100000|15",
  "David Abney|Former Chairman & CEO|UPS|UPS|Transport & logistics|United States|100|30|2|490000|20",
  "Daniel Ek|Co-founder & Executive Chair|Spotify|SPOT|Media & entertainment|Sweden|5|1.2|0.2|7500|5",
  "Jack Ma|Founder|Alibaba|BABA|Commerce & logistics|China|60|20|4|200000|35",
  "Mark Fields|Former President & CEO|Ford Motor Company|F|Automotive & energy|United States|100|21|2|177000|25",
  "Jeff Immelt|Former Chair & CEO|GE|GE|Industrial technology|United States|80|8|2|53000|15",
  "N. R. Narayana Murthy|Co-founder & Chairman Emeritus|Infosys|INFY|Enterprise technology|India|10|8|2|320000|15",
  "David Duffield|Founder & former CEO|Workday|WDAY|Enterprise technology|United States|5|4|0.5|21000|10",
  "Peter Thiel|Co-founder & Chairman|Palantir|PLTR|Enterprise technology|United States|5|2|0.3|4500|5",
  "Brian Armstrong|Co-founder & CEO|Coinbase|COIN|Finance & payments|United States|5|5|1|4000|12",
  "Tony Xu|Co-founder & CEO|DoorDash|DASH|Mobility & delivery|United States|10|3|0.5|23000|12",
].map((row) => {
  const [
    name,
    role,
    company,
    ticker,
    sector,
    country,
    baselineMarketCapUsdBn,
    annualPayrollUsdBn,
    annualTaxesUsdBn,
    companyEmployees,
    ecosystemInvestmentUsdBn,
  ] = row.split("|");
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
    baselineMarketCapUsdBn: Number(baselineMarketCapUsdBn),
    annualPayrollUsdBn: Number(annualPayrollUsdBn),
    annualTaxesUsdBn: Number(annualTaxesUsdBn),
    companyEmployees: Number(companyEmployees),
    ecosystemInvestmentUsdBn: Number(ecosystemInvestmentUsdBn),
    sourceUrl: `https://www.sec.gov/edgar/search/#/q=${encodeURIComponent(ticker)}`,
    wikipediaTitle: name,
  };
});

export const additionalLeaders: LeaderInput[] = leaderRows;
