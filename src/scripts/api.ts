interface TcgDexCardSummary {
  id: string;
  localId: string;
  name: string;
  image?: string;
}

interface TcgDexCardDetail {
  id: string;
  name: string;
  image?: string;
  rarity?: string;
  set: {
    id: string;
    name: string;
  };
}

interface TcgDexSet {
  id: string;
  name: string;
  releaseDate?: string;
}

export interface CardData {
  id: string;
  name: string;
  setName: string;
  year: string;
  rarity: string;
  imageSmall: string;
  imageLarge: string;
  price: number | null;
}

const BASE_URL = "https://api.tcgdex.net/v2/en";

// Cache set release dates to avoid duplicate requests
const setDateCache = new Map<string, string>();

async function fetchSetYear(setId: string): Promise<string> {
  if (setDateCache.has(setId)) return setDateCache.get(setId)!;

  try {
    const res = await fetch(`${BASE_URL}/sets/${setId}`);
    if (!res.ok) return "N/A";
    const set: TcgDexSet = await res.json();
    const year = set.releaseDate?.substring(0, 4) || "N/A";
    setDateCache.set(setId, year);
    return year;
  } catch {
    return "N/A";
  }
}

async function fetchCardDetail(id: string): Promise<TcgDexCardDetail | null> {
  try {
    const res = await fetch(`${BASE_URL}/cards/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchChanseyCards(): Promise<CardData[]> {
  // Step 1: Get all Chansey card summaries
  const res = await fetch(`${BASE_URL}/cards?name=Chansey`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  const summaries: TcgDexCardSummary[] = await res.json();

  // Step 2: Fetch details for each card (parallel, batched)
  const batchSize = 10;
  const details: TcgDexCardDetail[] = [];

  for (let i = 0; i < summaries.length; i += batchSize) {
    const batch = summaries.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((s) => fetchCardDetail(s.id)));
    for (const r of results) {
      if (r) details.push(r);
    }
  }

  // Step 3: Fetch set years (unique sets only, parallel)
  const uniqueSetIds = [...new Set(details.map((d) => d.set.id))];
  await Promise.all(uniqueSetIds.map((id) => fetchSetYear(id)));

  // Step 4: Map to CardData
  const cards: CardData[] = details
    .filter((d) => d.image)
    .map((d) => ({
      id: d.id,
      name: d.name,
      setName: d.set.name,
      year: setDateCache.get(d.set.id) || "N/A",
      rarity: d.rarity || "Unknown",
      imageSmall: `${d.image}/low.webp`,
      imageLarge: `${d.image}/high.webp`,
      price: null,
    }));

  // Sort: year descending, then set name ascending
  cards.sort((a, b) => {
    const yearDiff = b.year.localeCompare(a.year);
    if (yearDiff !== 0) return yearDiff;
    return a.setName.localeCompare(b.setName);
  });

  return cards;
}
