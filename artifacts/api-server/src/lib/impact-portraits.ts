export type Portrait = {
  portraitUrl: string;
  portraitSourceUrl: string;
  portraitAttribution: string;
};

type Person = { name: string };

type WikidataResponse = {
  results?: {
    bindings?: Array<{
      name: { value: string };
      image: { value: string };
    }>;
  };
};

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
let cachedAt = 0;
let cachedPortraits = new Map<string, Portrait>();
let inFlight: Promise<Map<string, Portrait>> | undefined;

async function resolvePortraits(people: Person[]): Promise<Map<string, Portrait>> {
  const labels = [...new Set(people.map(({ name }) => name))];
  const values = labels.map((name) => `${JSON.stringify(name)}@en`).join(" ");
  const sparql = `SELECT ?name ?image WHERE { VALUES ?name { ${values} } ?person rdfs:label ?name; wdt:P18 ?image. }`;
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("query", sparql);
  url.searchParams.set("format", "json");

  const response = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": "ImpactIndex/1.0 (portrait source lookup)",
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Wikidata returned ${response.status}`);
  }

  const payload = (await response.json()) as WikidataResponse;
  const portraits = new Map<string, Portrait>();
  for (const binding of payload.results?.bindings ?? []) {
    const fileName = decodeURIComponent(
      binding.image.value.slice(binding.image.value.lastIndexOf("/") + 1),
    );
    if (!fileName || portraits.has(binding.name.value)) continue;
    const encodedFileName = encodeURIComponent(fileName);
    portraits.set(binding.name.value, {
      portraitUrl: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodedFileName}?width=360`,
      portraitSourceUrl: `https://commons.wikimedia.org/wiki/File:${encodedFileName}`,
      portraitAttribution: "Wikimedia Commons · creator and license on file page",
    });
  }
  return portraits;
}

export async function getImpactPortraits(people: Person[]): Promise<Map<string, Portrait>> {
  if (cachedAt > 0 && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedPortraits;
  }
  if (inFlight) return inFlight;

  inFlight = resolvePortraits(people);
  try {
    const portraits = await inFlight;
    cachedPortraits = portraits;
    cachedAt = Date.now();
    return portraits;
  } catch (error) {
    if (cachedAt > 0) return cachedPortraits;
    throw error;
  } finally {
    inFlight = undefined;
  }
}
