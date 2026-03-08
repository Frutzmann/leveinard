export interface PokemonCard {
  id: string;
  name: string;
  set: {
    name: string;
    releaseDate: string;
  };
  rarity: string | null;
  images: {
    small: string;
    large: string;
  };
  cardmarket?: {
    prices?: {
      averageSellPrice?: number;
    };
  };
}

interface ApiResponse {
  data: PokemonCard[];
  page: number;
  pageSize: number;
  count: number;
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

export async function fetchChanseyCards(): Promise<CardData[]> {
  const allCards: PokemonCard[] = [];
  let page = 1;
  const pageSize = 250;

  while (true) {
    const url = `https://api.pokemontcg.io/v2/cards?q=name:chansey&pageSize=${pageSize}&page=${page}`;
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`API error: ${res.status} ${res.statusText}`);
    }

    const json: ApiResponse = await res.json();
    allCards.push(...json.data);

    if (allCards.length >= json.totalCount) break;
    page++;
  }

  return allCards
    .map((card) => ({
      id: card.id,
      name: card.name,
      setName: card.set.name,
      year: card.set.releaseDate?.substring(0, 4) || "N/A",
      rarity: card.rarity || "Unknown",
      imageSmall: card.images.small,
      imageLarge: card.images.large,
      price: card.cardmarket?.prices?.averageSellPrice ?? null,
    }))
    .sort((a, b) => {
      const yearDiff = b.year.localeCompare(a.year);
      if (yearDiff !== 0) return yearDiff;
      return a.setName.localeCompare(b.setName);
    });
}
