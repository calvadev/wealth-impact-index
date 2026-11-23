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
  "Hock Tan|President & CEO|Broadcom|AVGO|Semiconductors|United States|100|12|4|37000|45",
  "Ron Vachris|President & CEO|Costco|COST|Retail & commerce|United States|250|26|2|333000|10",
  "Ted Decker|Chairman, President & CEO|Home Depot|HD|Retail & commerce|United States|200|20|4|470000|15",
  "Michael Miebach|CEO|Mastercard|MA|Finance & payments|United States|90|4|2|35000|10",
  "Ryan McInerney|CEO|Visa|V|Finance & payments|United States|100|4|3|30000|12",
  "Shantanu Narayen|Chair & CEO|Adobe|ADBE|Enterprise technology|United States|100|7|1.5|30000|20",
  "Marc Benioff|Chair, CEO & co-founder|Salesforce|CRM|Enterprise technology|United States|50|15|1|76000|30",
  "Ted Sarandos|Co-CEO|Netflix|NFLX|Media & entertainment|United States|20|6|1|14000|20",
  "Brian Roberts|Chairman & CEO|Comcast|CMCSA|Media & communications|United States|100|35|5|180000|20",
  "Henrique Braun|CEO|Coca-Cola|KO|Consumer goods|United States|100|5|2|69000|15",
  "Robert Davis|Chairman & CEO|Merck|MRK|Healthcare & life sciences|United States|100|7|3|75000|16",
  "Albert Bourla|Chairman & CEO|Pfizer|PFE|Healthcare & life sciences|United States|150|10|3|81000|22",
  "David Ricks|Chair & CEO|Eli Lilly|LLY|Healthcare & life sciences|United States|30|7|2|43000|25",
  "Jon Moeller|Chairman, President & CEO|Procter & Gamble|PG|Consumer goods|United States|300|18|4|109000|12",
  "Elliott Hill|President & CEO|Nike|NKE|Consumer goods|United States|90|8|1|77000|18",
  "Chris Kempczinski|Chairman & CEO|McDonald's|MCD|Food & hospitality|United States|150|4|2|150000|18",
  "Cristiano Amon|President & CEO|Qualcomm|QCOM|Semiconductors|United States|20|7|2|49000|18",
  "Chuck Robbins|Chair & CEO|Cisco|CSCO|Enterprise technology|United States|120|12|3|90000|30",
  "Arvind Krishna|Chairman & CEO|IBM|IBM|Enterprise technology|United States|130|18|2|290000|24",
  "Alex Karp|Co-founder & CEO|Palantir|PLTR|Enterprise technology|United States|8|2|0.2|4100|10",
  "George Kurtz|Co-founder & CEO|CrowdStrike|CRWD|Enterprise technology|United States|5|2|0.2|10000|8",
  "Rene Haas|CEO|Arm|ARM|Semiconductors|United States|20|2|0.5|8000|10",
  "Gary Dickerson|President & CEO|Applied Materials|AMAT|Semiconductors|United States|20|7|2|35000|16",
  "Lip-Bu Tan|CEO|Intel|INTC|Semiconductors|United States|200|16|1|108000|30",
  "Haviv Ilan|President & CEO|Texas Instruments|TXN|Semiconductors|United States|110|7|2|34000|15",
  "Tim Archer|President & CEO|Lam Research|LRCX|Semiconductors|United States|8|4|1|18000|10",
  "Ted Pick|Chairman & CEO|Morgan Stanley|MS|Finance & banking|United States|90|25|4|83000|20",
  "David Solomon|Chairman & CEO|Goldman Sachs|GS|Finance & banking|United States|70|19|3|46000|15",
  "Larry Fink|Chairman & CEO|BlackRock|BLK|Finance & investment|United States|80|8|1.5|22000|30",
  "Marvin Ellison|Chairman & CEO|Lowe's|LOW|Retail & commerce|United States|90|10|2|280000|10",
  "Michael Fiddelke|CEO|Target|TGT|Retail & commerce|United States|60|12|1.5|440000|10",
  "Raj Subramaniam|President & CEO|FedEx|FDX|Transport & logistics|United States|55|17|1|490000|15",
  "Carol Tomé|CEO|UPS|UPS|Transport & logistics|United States|110|28|2|490000|20",
  "Josh D'Amaro|CEO|Disney|DIS|Media & entertainment|United States|170|20|4|225000|20",
  "Mike Sievert|President & CEO|T-Mobile US|TMUS|Media & communications|United States|35|12|2|70000|15",
  "Alex Norström|Co-CEO|Spotify|SPOT|Media & entertainment|Sweden|5|1|0.2|7500|5",
  "Tobias Lütke|Founder & CEO|Shopify|SHOP|Commerce & logistics|Canada|10|2|0.2|8000|10",
  "Marcos Galperin|Founder & Executive Chair|MercadoLibre|MELI|Commerce & logistics|Argentina|10|3|0.5|80000|10",
  "C. C. Wei|Chairman & CEO|TSMC|TSM|Semiconductors|Taiwan|100|22|6|83000|65",
  "Eddie Wu|CEO|Alibaba|BABA|Commerce & logistics|China|100|15|3|125000|45",
  "Colin Huang|Founder|PDD Holdings|PDD|Commerce & logistics|China|30|8|2|23000|25",
  "Jim Farley|President & CEO|Ford Motor Company|F|Automotive & energy|United States|50|20|2|177000|25",
  "Koji Sato|President & CEO|Toyota|TM|Automotive & energy|Japan|250|35|10|380000|60",
  "Hiroki Totoki|President & CEO|Sony|SONY|Media & technology|Japan|90|12|3|110000|25",
  "Christian Klein|CEO|SAP|SAP|Enterprise technology|Germany|130|9|2|110000|24",
  "Christophe Fouquet|President & CEO|ASML|ASML|Semiconductors|Netherlands|40|10|5|44000|45",
  "Mike Doustdar|President & CEO|Novo Nordisk|NVO|Healthcare & life sciences|Denmark|80|8|3|68000|25",
  "Bernard Arnault|Chairman & CEO|LVMH|LVMUY|Consumer goods|France|25|30|5|215000|25",
  "Wael Sawan|CEO|Shell|SHEL|Energy|United Kingdom|180|18|16|96000|25",
  "Patrick Pouyanné|Chairman & CEO|TotalEnergies|TTE|Energy|France|100|12|12|100000|20",
  "Roland Busch|President & CEO|Siemens|SIEGY|Industrial technology|Germany|120|20|4|320000|30",
  "Larry Culp|Chairman & CEO|GE Aerospace|GE|Industrial technology|United States|70|9|3|53000|25",
  "Craig Arnold|Chair & CEO|Eaton|ETN|Industrial technology|United States|30|9|2|94000|20",
  "Julie Sweet|Chair & CEO|Accenture|ACN|Enterprise technology|Ireland|60|45|4|779000|25",
  "Salil Parekh|CEO|Infosys|INFY|Enterprise technology|India|30|8|2|330000|15",
  "Mike Henry|CEO|BHP|BHP|Materials & mining|Australia|60|12|12|90000|20",
  "Simon Trott|CEO|Rio Tinto|RIO|Materials & mining|United Kingdom|60|12|12|58000|22",
  "Jane Fraser|Chair & CEO|Citigroup|C|Finance & banking|United States|100|25|4|230000|18",
  "Brian Moynihan|Chairman & CEO|Bank of America|BAC|Finance & banking|United States|120|40|6|210000|25",
  "Charlie Scharf|CEO|Wells Fargo|WFC|Finance & banking|United States|100|35|5|215000|20",
  "Steve Squeri|Chairman & CEO|American Express|AXP|Finance & payments|United States|80|10|3|74000|14",
  "Rick Wurster|President & CEO|Charles Schwab|SCHW|Finance & investment|United States|70|8|2|32000|15",
  "Stephen Schwarzman|Co-founder & CEO|Blackstone|BX|Finance & investment|United States|10|6|1|4700|20",
  "Joe Bae|Co-CEO|KKR|KKR|Finance & investment|United States|30|6|1|4700|22",
  "Marc Rowan|Co-founder & CEO|Apollo Global Management|APO|Finance & investment|United States|15|7|2|6000|18",
  "David Joyner|President & CEO|CVS Health|CVS|Healthcare & life sciences|United States|100|45|2|300000|15",
  "Joaquin Duato|Chairman & CEO|Johnson & Johnson|JNJ|Healthcare & life sciences|United States|90|18|6|132000|25",
  "Robert Michael|Chair & CEO|AbbVie|ABBV|Healthcare & life sciences|United States|80|8|3|55000|22",
  "Robert Bradway|Chairman & CEO|Amgen|AMGN|Healthcare & life sciences|United States|40|7|2|28000|20",
  "Marc Casper|Chairman & CEO|Thermo Fisher Scientific|TMO|Healthcare & life sciences|United States|70|12|3|125000|20",
  "Rainer Blair|President & CEO|Danaher|DHR|Healthcare & life sciences|United States|60|10|2|63000|18",
  "Robert Ford|Chairman & CEO|Abbott Laboratories|ABT|Healthcare & life sciences|United States|90|12|3|115000|18",
  "Geoff Martha|Chairman & CEO|Medtronic|MDT|Healthcare & life sciences|Ireland|100|10|2|95000|20",
  "Mike Mahoney|Chair & CEO|Boston Scientific|BSX|Healthcare & life sciences|United States|40|5|1|48000|12",
  "Kevin Lobo|Chair & CEO|Stryker|SYK|Healthcare & life sciences|United States|40|7|2|53000|15",
  "Bill McDermott|Chair & CEO|ServiceNow|NOW|Enterprise technology|United States|10|5|0.5|26000|18",
  "Carl Eschenbach|CEO|Workday|WDAY|Enterprise technology|United States|10|4|0.3|21000|12",
  "Sridhar Ramaswamy|CEO|Snowflake|SNOW|Enterprise technology|United States|10|2|0.2|9000|12",
  "Olivier Pomel|Co-founder & CEO|Datadog|DDOG|Enterprise technology|United States|5|2|0.2|6000|8",
  "CJ Desai|President & CEO|MongoDB|MDB|Enterprise technology|United States|5|2|0.2|5000|8",
  "Mike Cannon-Brookes|Co-founder & CEO|Atlassian|TEAM|Enterprise technology|Australia|10|3|0.3|13000|12",
  "Matthew Prince|Co-founder & CEO|Cloudflare|NET|Enterprise technology|United States|5|2|0.2|4000|10",
  "Todd McKinnon|Co-founder & CEO|Okta|OKTA|Enterprise technology|United States|5|2|0.2|6000|8",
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
