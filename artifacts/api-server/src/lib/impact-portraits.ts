type Person = {
  name: string;
  wikipediaTitle?: string;
};

export type Portrait = {
  portraitUrl: string | null;
  portraitSourceUrl: string | null;
  portraitAttribution: string | null;
};

type WikipediaPage = {
  title: string;
  pageimage?: string;
};

type CommonsPage = {
  title: string;
  imageinfo?: Array<{
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
};

type SearchResult = { title: string };

type WikiResponse = {
  query?: { pages?: Record<string, WikipediaPage> };
};

type CommonsResponse = {
  query?: {
    pages?: Record<string, CommonsPage>;
    search?: SearchResult[];
  };
};

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
let cachedAt = 0;
let cachedPortraits = new Map<string, Portrait>();
let inFlight: Promise<Map<string, Portrait>> | undefined;

function groups<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++;
        results[index] = await mapper(items[index]);
      }
    }),
  );
  return results;
}

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ImpactIndex/1.0 (public leader portraits; Wikimedia source credits)",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error(`Wikimedia returned ${response.status}`);
  }
  return (await response.json()) as T;
}

function addQuery(url: URL, params: Record<string, string>): URL {
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url;
}

function normalized(value: string): string {
  return value.replace(/^File:/i, "").replaceAll("_", " ").trim().toLowerCase();
}

function allowedLicense(value: string): boolean {
  return (
    /^CC BY(?:-SA)?\s/i.test(value) ||
    /^Public domain/i.test(value) ||
    /^CC0\b/i.test(value) ||
    /^PDM\b/i.test(value) ||
    /^Free Art License\b/i.test(value)
  );
}

function plainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isLikelyPortraitFile(title: string, personName: string): boolean {
  const lowered = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (!/\.(jpe?g|png|webp)$/i.test(lowered)) return false;
  if (/logo|chart|graph|caricature|illustration|flag|map|collage|screenshot/.test(lowered)) {
    return false;
  }

  const tokens = personName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2);
  if (tokens.length === 0) return true;
  return tokens.some((token) => token.length >= 4 && lowered.includes(token));
}

async function fetchWikipediaImages(people: Person[]): Promise<Map<string, string>> {
  const imageByPerson = new Map<string, string>();
  const pages = await Promise.all(
    groups(people, 50).map(async (group) => {
      const url = addQuery(new URL("https://en.wikipedia.org/w/api.php"), {
        action: "query",
        format: "json",
        redirects: "1",
        prop: "pageimages",
        piprop: "name",
        titles: group.map((person) => person.wikipediaTitle ?? person.name).join("|"),
      });
      const response = await fetchJson<WikiResponse>(url);
      return Object.values(response.query?.pages ?? {});
    }),
  );

  const pageByName = new Map(
    pages
      .flat()
      .map((page) => [normalized(page.title), page] as const),
  );
  for (const person of people) {
    const title = person.wikipediaTitle ?? person.name;
    const page = pageByName.get(normalized(title)) ?? pageByName.get(normalized(person.name));
    if (page?.pageimage) imageByPerson.set(person.name, page.pageimage);
  }
  return imageByPerson;
}

async function searchCommonsImage(person: Person): Promise<string | null> {
  const url = addQuery(new URL("https://commons.wikimedia.org/w/api.php"), {
    action: "query",
    format: "json",
    list: "search",
    srnamespace: "6",
    srsearch: person.name,
    srlimit: "8",
  });
  const result = await fetchJson<CommonsResponse>(url);
  const candidate = result.query?.search?.find((item) =>
    isLikelyPortraitFile(item.title, person.name),
  );
  return candidate?.title.replace(/^File:/i, "") ?? null;
}

async function fetchCommonsInfo(fileNames: string[]): Promise<Map<string, CommonsPage["imageinfo"]>> {
  const responses = await Promise.all(
    groups([...new Set(fileNames)], 50).map(async (group) => {
      const url = addQuery(new URL("https://commons.wikimedia.org/w/api.php"), {
        action: "query",
        format: "json",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "360",
        titles: group.map((name) => `File:${name}`).join("|"),
      });
      const result = await fetchJson<CommonsResponse>(url);
      return Object.values(result.query?.pages ?? {});
    }),
  );

  const infoByFile = new Map<string, CommonsPage["imageinfo"]>();
  for (const page of responses.flat()) {
    if (page.imageinfo?.[0]) infoByFile.set(normalized(page.title), page.imageinfo);
  }
  return infoByFile;
}

function toPortrait(
  page: CommonsPage["imageinfo"],
  fallbackPage: string | undefined,
): Portrait | null {
  const info = page?.[0];
  const metadata = info?.extmetadata ?? {};
  const license = plainText(metadata.LicenseShortName?.value ?? "");
  if (!info?.thumburl || !allowedLicense(license)) return null;

  const artist = plainText(metadata.Artist?.value ?? "");
  return {
    portraitUrl: info.thumburl,
    portraitSourceUrl: info.descriptionurl ?? fallbackPage ?? null,
    portraitAttribution: `${artist || "Wikimedia Commons"} · ${license}`,
  };
}

async function resolvePortraits(people: Person[]): Promise<Map<string, Portrait>> {
  const pageImageByPerson = await fetchWikipediaImages(people);
  const initialFiles = [...pageImageByPerson.values()];
  const initialInfo = await fetchCommonsInfo(initialFiles);
  const portraits = new Map<string, Portrait>();
  const needsSearch: Person[] = [];

  for (const person of people) {
    const pageImage = pageImageByPerson.get(person.name);
    const portrait = pageImage
      ? toPortrait(initialInfo.get(normalized(pageImage)), `https://en.wikipedia.org/wiki/${encodeURIComponent(person.wikipediaTitle ?? person.name)}`)
      : null;
    if (portrait) portraits.set(person.name, portrait);
    else needsSearch.push(person);
  }

  const searchResults = await mapLimit(needsSearch, 8, async (person) => {
    try {
      return { person, file: await searchCommonsImage(person) };
    } catch {
      return { person, file: null };
    }
  });
  const searchedFiles = new Map<string, string>();
  for (const result of searchResults) {
    if (result.file) searchedFiles.set(result.person.name, result.file);
  }
  const searchInfo = await fetchCommonsInfo([...searchedFiles.values()]);
  for (const [name, file] of searchedFiles) {
    const portrait = toPortrait(searchInfo.get(normalized(file)), undefined);
    if (portrait) portraits.set(name, portrait);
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
    if (cachedPortraits.size > 0) return cachedPortraits;
    throw error;
  } finally {
    inFlight = undefined;
  }
}
