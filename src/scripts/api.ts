interface TcgDexCardSummary {
  id: string;
  localId: string;
  name: string;
  image?: string;
}

interface VariantDetailed {
  type: string;
  subtype?: string;
  size?: string;
  stamp?: string[];
}

interface TcgDexCardDetail {
  id: string;
  name: string;
  image?: string;
  rarity?: string;
  localId?: string;
  set: {
    id: string;
    name: string;
  };
  variants_detailed?: VariantDetailed[];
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
  variant: string;
  imageSmall: string;
  imageLarge: string;
  region: "ja" | "en";
}

const TCGDEX_URL_EN = "https://api.tcgdex.net/v2/en";
const TCGDEX_URL_JA = "https://api.tcgdex.net/v2/ja";

const JA_EXACT_NAMES = ["ラッキー", "チャンジー"];
const EN_EXACT_NAMES = ["Chansey"];

const setDateCache = new Map<string, string>();

async function fetchSetYear(setId: string, baseUrl: string): Promise<string> {
  if (setDateCache.has(setId)) return setDateCache.get(setId)!;
  try {
    const res = await fetch(`${baseUrl}/sets/${setId}`);
    if (!res.ok) return "N/A";
    const set: TcgDexSet = await res.json();
    const year = set.releaseDate?.substring(0, 4) || "N/A";
    setDateCache.set(setId, year);
    return year;
  } catch {
    return "N/A";
  }
}

async function fetchCardDetail(
  id: string,
  baseUrl: string,
): Promise<TcgDexCardDetail | null> {
  try {
    const res = await fetch(`${baseUrl}/cards/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function formatVariant(v: VariantDetailed): string {
  const parts: string[] = [];

  if (v.type === "holo") parts.push("Holo");
  else if (v.type === "reverse") parts.push("Reverse Holo");
  else if (v.type === "normal") parts.push("Normal");
  else parts.push(v.type);

  if (v.subtype === "shadowless") parts.push("Shadowless");
  else if (v.subtype === "1999-2000-copyright") parts.push("1999-2000");
  else if (v.subtype === "unlimited") parts.push("Unlimited");

  if (v.stamp?.includes("1st-edition")) parts.push("1st Edition");

  return parts.join(" · ");
}

function isExactName(name: string, exactNames: string[]): boolean {
  return exactNames.includes(name);
}

async function fetchSummaries(
  baseUrl: string,
  names: string[],
  exactNames: string[],
): Promise<TcgDexCardSummary[]> {
  const allSummaries: TcgDexCardSummary[] = [];
  for (const name of names) {
    try {
      const res = await fetch(
        `${baseUrl}/cards?name=${encodeURIComponent(name)}`,
      );
      if (!res.ok) continue;
      const summaries: TcgDexCardSummary[] = await res.json();
      const filtered = summaries.filter((s) => isExactName(s.name, exactNames));
      allSummaries.push(...filtered);
    } catch {
      continue;
    }
  }
  return allSummaries;
}

async function fetchDetailsInBatch(
  ids: string[],
  baseUrl: string,
): Promise<TcgDexCardDetail[]> {
  const batchSize = 10;
  const details: TcgDexCardDetail[] = [];
  for (let i = 0; i < ids.length; i += batchSize) {
    const batch = ids.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((id) => fetchCardDetail(id, baseUrl)),
    );
    for (const r of results) {
      if (r) details.push(r);
    }
  }
  return details;
}

function detailToCards(
  d: TcgDexCardDetail,
  year: string,
  region: "ja" | "en",
): CardData[] {
  const cards: CardData[] = [];
  const displayName = "ラッキー";

  if (!d.image) return cards;

  const variants = d.variants_detailed;
  if (variants && variants.length > 0) {
    for (const v of variants) {
      cards.push({
        id: `${d.id}-${v.type}-${v.subtype || ""}${v.stamp?.join("-") || ""}`,
        name: displayName,
        setName: d.set.name,
        year,
        rarity: d.rarity || "Unknown",
        variant: formatVariant(v),
        imageSmall: `${d.image}/low.webp`,
        imageLarge: `${d.image}/high.webp`,
        region,
      });
    }
  } else {
    cards.push({
      id: d.id,
      name: displayName,
      setName: d.set.name,
      year,
      rarity: d.rarity || "Unknown",
      variant: "Normal",
      imageSmall: `${d.image}/low.webp`,
      imageLarge: `${d.image}/high.webp`,
      region,
    });
  }
  return cards;
}

function dedupKey(card: CardData, localId?: string): string {
  return `${card.year}-${card.rarity}-${localId || card.id}`;
}

// TCG Classic (2023) - not in TCGdex
const manualCards: CardData[] = [
  {
    id: "clf-015",
    name: "ラッキー",
    setName: "ポケモンカードゲーム Classic",
    year: "2023",
    rarity: "Holo Rare",
    variant: "Holo",
    imageSmall: "https://www.serebii.net/card/th/classicvenusaur/15.jpg",
    imageLarge: "https://www.serebii.net/card/classicvenusaur/15.jpg",
    region: "ja",
  },
];

export async function fetchChanseyCards(): Promise<CardData[]> {
  // Fetch JA and EN summaries in parallel
  const [jaSummaries, enSummaries] = await Promise.all([
    fetchSummaries(TCGDEX_URL_JA, JA_EXACT_NAMES, JA_EXACT_NAMES),
    fetchSummaries(TCGDEX_URL_EN, EN_EXACT_NAMES, EN_EXACT_NAMES),
  ]);

  // Fetch details in parallel
  const [jaDetails, enDetails] = await Promise.all([
    fetchDetailsInBatch(
      jaSummaries.map((s) => s.id),
      TCGDEX_URL_JA,
    ),
    fetchDetailsInBatch(
      enSummaries.map((s) => s.id),
      TCGDEX_URL_EN,
    ),
  ]);

  // Fetch all set years
  const allDetails = [...jaDetails, ...enDetails];
  const uniqueSetIds = [...new Set(allDetails.map((d) => d.set.id))];
  await Promise.all([
    ...uniqueSetIds.map((id) => fetchSetYear(id, TCGDEX_URL_EN)),
    ...uniqueSetIds.map((id) => fetchSetYear(id, TCGDEX_URL_JA)),
  ]);

  // Build JA cards (only those with images)
  const jaCards: CardData[] = [];
  const jaDedup = new Set<string>();

  for (const d of jaDetails) {
    if (!d.image) continue;
    const year = setDateCache.get(d.set.id) || "N/A";
    const cards = detailToCards(d, year, "ja");
    for (const card of cards) {
      const key = dedupKey(card, d.localId);
      jaDedup.add(key);
      jaCards.push(card);
    }
  }

  // Build EN cards, skipping duplicates already covered by JA
  const enCards: CardData[] = [];

  for (const d of enDetails) {
    if (!d.image) continue;
    const year = setDateCache.get(d.set.id) || "N/A";
    const key = dedupKey(
      { year, rarity: d.rarity || "Unknown" } as CardData,
      d.localId,
    );
    if (jaDedup.has(key)) continue;

    const cards = detailToCards(d, year, "en");
    enCards.push(...cards);
  }

  const allCards = [...jaCards, ...enCards, ...manualCards];

  allCards.sort((a, b) => {
    const yearDiff = b.year.localeCompare(a.year);
    if (yearDiff !== 0) return yearDiff;
    const setDiff = a.setName.localeCompare(b.setName);
    if (setDiff !== 0) return setDiff;
    return a.variant.localeCompare(b.variant);
  });

  return allCards;
}
