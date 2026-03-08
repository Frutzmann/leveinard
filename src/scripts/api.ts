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

interface PokemonTcgCard {
  id: string;
  name: string;
  set: { name: string };
  cardmarket?: {
    prices?: {
      averageSellPrice?: number;
    };
  };
}

interface PokemonTcgResponse {
  data: PokemonTcgCard[];
  totalCount: number;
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

const TCGDEX_URL = "https://api.tcgdex.net/v2/en";

const setDateCache = new Map<string, string>();

async function fetchSetYear(setId: string): Promise<string> {
  if (setDateCache.has(setId)) return setDateCache.get(setId)!;
  try {
    const res = await fetch(`${TCGDEX_URL}/sets/${setId}`);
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
    const res = await fetch(`${TCGDEX_URL}/cards/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchPricesFromPokemonTcg(): Promise<Map<string, number>> {
  const priceMap = new Map<string, number>();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      "https://api.pokemontcg.io/v2/cards?q=name:chansey&pageSize=250&select=name,set,cardmarket",
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return priceMap;
    const json: PokemonTcgResponse = await res.json();
    for (const card of json.data) {
      const price = card.cardmarket?.prices?.averageSellPrice;
      if (price != null) {
        const key = `${card.name}|${card.set.name}`.toLowerCase();
        priceMap.set(key, price);
      }
    }
  } catch {
    // pokemontcg.io unavailable, prices will be null
  }
  return priceMap;
}

export async function fetchChanseyCards(): Promise<CardData[]> {
  // Fetch card list from TCGdex
  const res = await fetch(`${TCGDEX_URL}/cards?name=Chansey`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  const summaries: TcgDexCardSummary[] = await res.json();

  // Fetch details in parallel batches + prices in parallel
  const batchSize = 10;
  const details: TcgDexCardDetail[] = [];
  const pricesPromise = fetchPricesFromPokemonTcg();

  for (let i = 0; i < summaries.length; i += batchSize) {
    const batch = summaries.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((s) => fetchCardDetail(s.id)));
    for (const r of results) {
      if (r) details.push(r);
    }
  }

  // Fetch set years
  const uniqueSetIds = [...new Set(details.map((d) => d.set.id))];
  await Promise.all(uniqueSetIds.map((id) => fetchSetYear(id)));

  // Wait for prices
  const priceMap = await pricesPromise;

  // Map to CardData
  const cards: CardData[] = details
    .filter((d) => d.image)
    .map((d) => {
      const priceKey = `${d.name}|${d.set.name}`.toLowerCase();
      return {
        id: d.id,
        name: d.name,
        setName: d.set.name,
        year: setDateCache.get(d.set.id) || "N/A",
        rarity: d.rarity || "Unknown",
        imageSmall: `${d.image}/low.webp`,
        imageLarge: `${d.image}/high.webp`,
        price: priceMap.get(priceKey) ?? null,
      };
    });

  cards.sort((a, b) => {
    const yearDiff = b.year.localeCompare(a.year);
    if (yearDiff !== 0) return yearDiff;
    return a.setName.localeCompare(b.setName);
  });

  return cards;
}
