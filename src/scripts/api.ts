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

function formatVariant(v: VariantDetailed): string {
  const parts: string[] = [];

  // Type
  if (v.type === "holo") parts.push("Holo");
  else if (v.type === "reverse") parts.push("Reverse Holo");
  else if (v.type === "normal") parts.push("Normal");
  else parts.push(v.type);

  // Subtype
  if (v.subtype === "shadowless") parts.push("Shadowless");
  else if (v.subtype === "1999-2000-copyright") parts.push("1999-2000");
  else if (v.subtype === "unlimited") parts.push("Unlimited");

  // Stamps
  if (v.stamp?.includes("1st-edition")) parts.push("1st Edition");

  return parts.join(" · ");
}

// TCG Classic (2023) - not in TCGdex
const manualCards: CardData[] = [
  {
    id: "clv-015",
    name: "Chansey",
    setName: "Trading Card Game Classic",
    year: "2023",
    rarity: "Holo Rare",
    variant: "Holo",
    imageSmall: "https://www.serebii.net/card/th/classicvenusaur/15.jpg",
    imageLarge: "https://www.serebii.net/card/classicvenusaur/15.jpg",
  },
];

export async function fetchChanseyCards(): Promise<CardData[]> {
  const res = await fetch(`${TCGDEX_URL}/cards?name=Chansey`);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  const summaries: TcgDexCardSummary[] = await res.json();

  const batchSize = 10;
  const details: TcgDexCardDetail[] = [];

  for (let i = 0; i < summaries.length; i += batchSize) {
    const batch = summaries.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((s) => fetchCardDetail(s.id)));
    for (const r of results) {
      if (r) details.push(r);
    }
  }

  const uniqueSetIds = [...new Set(details.map((d) => d.set.id))];
  await Promise.all(uniqueSetIds.map((id) => fetchSetYear(id)));

  // Explode each card into its variants
  const cards: CardData[] = [];

  for (const d of details) {
    if (!d.image) continue;

    const year = setDateCache.get(d.set.id) || "N/A";
    const variants = d.variants_detailed;

    if (variants && variants.length > 0) {
      for (const v of variants) {
        cards.push({
          id: `${d.id}-${v.type}-${v.subtype || ""}${v.stamp?.join("-") || ""}`,
          name: d.name,
          setName: d.set.name,
          year,
          rarity: d.rarity || "Unknown",
          variant: formatVariant(v),
          imageSmall: `${d.image}/low.webp`,
          imageLarge: `${d.image}/high.webp`,
        });
      }
    } else {
      cards.push({
        id: d.id,
        name: d.name,
        setName: d.set.name,
        year,
        rarity: d.rarity || "Unknown",
        variant: "Normal",
        imageSmall: `${d.image}/low.webp`,
        imageLarge: `${d.image}/high.webp`,
      });
    }
  }

  // Add manual cards
  cards.push(...manualCards);

  cards.sort((a, b) => {
    const yearDiff = b.year.localeCompare(a.year);
    if (yearDiff !== 0) return yearDiff;
    const setDiff = a.setName.localeCompare(b.setName);
    if (setDiff !== 0) return setDiff;
    return a.variant.localeCompare(b.variant);
  });

  return cards;
}
