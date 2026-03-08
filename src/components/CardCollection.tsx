import { useEffect, useState } from "react";
import { fetchChanseyCards, type CardData } from "@/scripts/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, ArrowUp, ArrowDown, Loader2 } from "lucide-react";

type SortKey = "name" | "setName" | "year" | "rarity" | "variant" | "region";

function getRegionColor(region: string): string {
  if (region === "ja") return "bg-red-400/20 text-red-700 border-red-300";
  return "bg-blue-400/20 text-blue-700 border-blue-300";
}

function getRegionLabel(region: string): string {
  return region === "ja" ? "🇯🇵 JA" : "🇬🇧 EN";
}

function getVariantColor(variant: string): string {
  const v = variant.toLowerCase();
  if (v.includes("reverse")) return "bg-blue-400/20 text-blue-700 border-blue-300";
  if (v.includes("holo")) return "bg-amber-400/20 text-amber-700 border-amber-300";
  return "bg-gray-300/30 text-gray-600 border-gray-300";
}

function getRarityColor(rarity: string): string {
  const r = rarity.toLowerCase();
  if (r.includes("secret") || r.includes("illustration"))
    return "bg-amber-400/20 text-amber-700 border-amber-300";
  if (r.includes("ultra") || r.includes("art"))
    return "bg-purple-400/20 text-purple-700 border-purple-300";
  if (r.includes("rare") && r.includes("holo"))
    return "bg-sky-400/20 text-sky-700 border-sky-300";
  if (r.includes("rare"))
    return "bg-yellow-400/20 text-yellow-700 border-yellow-300";
  if (r.includes("uncommon"))
    return "bg-emerald-400/20 text-emerald-700 border-emerald-300";
  if (r.includes("common"))
    return "bg-gray-300/30 text-gray-600 border-gray-300";
  return "bg-pink-200/30 text-pink-700 border-pink-300";
}

export default function CardCollection() {
  const [cards, setCards] = useState<CardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("year");
  const [sortAsc, setSortAsc] = useState(false);
  const [lightboxCard, setLightboxCard] = useState<CardData | null>(null);

  useEffect(() => {
    fetchChanseyCards()
      .then((data) => {
        setCards(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
        setLoading(false);
      });
  }, []);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === "name" || key === "setName" || key === "rarity" || key === "variant");
    }
  }

  const sorted = [...cards].sort((a, b) => {
    const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
    return sortAsc ? cmp : -cmp;
  });

  function SortIcon({ column }: { column: SortKey }) {
    if (sortKey !== column) return <ArrowUpDown className="ml-1 h-3 w-3 opacity-40" />;
    return sortAsc ? (
      <ArrowUp className="ml-1 h-3 w-3" />
    ) : (
      <ArrowDown className="ml-1 h-3 w-3" />
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-pink blur-xl opacity-30 animate-pulse" />
          <Loader2 className="h-10 w-10 animate-spin text-pink-dark relative" />
        </div>
        <p className="text-muted-foreground text-sm">Chargement des cartes Leveinard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md rounded-xl bg-card border border-destructive/20 p-8 text-center shadow-sm">
        <p className="text-destructive font-medium">Erreur lors du chargement</p>
        <p className="text-muted-foreground text-sm mt-2">{error}</p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile sort buttons */}
      <div className="flex gap-2 flex-wrap mb-4 md:hidden">
        {(["year", "setName", "rarity", "variant"] as SortKey[]).map((key) => (
          <Button
            key={key}
            variant={sortKey === key ? "default" : "outline"}
            size="sm"
            onClick={() => handleSort(key)}
            className="rounded-full text-xs"
          >
            {key === "year" && "Annee"}
            {key === "setName" && "Collection"}
            {key === "rarity" && "Rarete"}
            {key === "variant" && "Variante"}
            {sortKey === key && (sortAsc ? " ↑" : " ↓")}
          </Button>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl bg-card border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/10 hover:bg-primary/15 border-b-primary/20">
              <TableHead className="w-[80px]">Image</TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("name")}>
                <span className="inline-flex items-center">Nom <SortIcon column="name" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("setName")}>
                <span className="inline-flex items-center">Collection <SortIcon column="setName" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("year")}>
                <span className="inline-flex items-center">Annee <SortIcon column="year" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("rarity")}>
                <span className="inline-flex items-center">Rarete <SortIcon column="rarity" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("variant")}>
                <span className="inline-flex items-center">Variante <SortIcon column="variant" /></span>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("region")}>
                <span className="inline-flex items-center">Region <SortIcon column="region" /></span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((card) => (
              <TableRow key={card.id} className="group">
                <TableCell>
                  <img
                    src={card.imageSmall}
                    alt={card.name}
                    loading="lazy"
                    className="w-14 rounded-md cursor-pointer transition-transform duration-200 group-hover:scale-105 hover:shadow-lg"
                    onClick={() => setLightboxCard(card)}
                  />
                </TableCell>
                <TableCell className="font-medium">{card.name}</TableCell>
                <TableCell className="text-muted-foreground">{card.setName}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="font-mono text-xs">
                    {card.year}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${getRarityColor(card.rarity)}`}>
                    {card.rarity}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${getVariantColor(card.variant)}`}>
                    {card.variant}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${getRegionColor(card.region)}`}>
                    {getRegionLabel(card.region)}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile card layout */}
      <div className="flex flex-col gap-3 md:hidden">
        {sorted.map((card) => (
          <div
            key={card.id}
            className="flex gap-4 rounded-xl bg-card border p-3 shadow-sm items-center"
          >
            <img
              src={card.imageSmall}
              alt={card.name}
              loading="lazy"
              className="w-20 rounded-lg cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setLightboxCard(card)}
            />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{card.name}</p>
              <p className="text-xs text-muted-foreground truncate">{card.setName}</p>
              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                <Badge variant="secondary" className="font-mono text-[10px] h-4">
                  {card.year}
                </Badge>
                <Badge variant="outline" className={`text-[10px] h-4 ${getRarityColor(card.rarity)}`}>
                  {card.rarity}
                </Badge>
                <Badge variant="outline" className={`text-[10px] h-4 ${getVariantColor(card.variant)}`}>
                  {card.variant}
                </Badge>
                <Badge variant="outline" className={`text-[10px] h-4 ${getRegionColor(card.region)}`}>
                  {getRegionLabel(card.region)}
                </Badge>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Card count */}
      <p className="text-center text-sm text-muted-foreground mt-6">
        {cards.length} carte{cards.length > 1 ? "s" : ""} trouvee{cards.length > 1 ? "s" : ""}
      </p>

      {/* Lightbox */}
      <Dialog
        open={lightboxCard !== null}
        onOpenChange={(open) => {
          if (!open) setLightboxCard(null);
        }}
      >
        <DialogContent
          className="max-w-sm sm:max-w-md p-2 bg-transparent border-none shadow-none ring-0"
          showCloseButton={false}
        >
          <DialogTitle className="sr-only">
            {lightboxCard?.name ?? "Card"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Image en grand de la carte {lightboxCard?.name}
          </DialogDescription>
          {lightboxCard && (
            <img
              src={lightboxCard.imageLarge}
              alt={lightboxCard.name}
              className="w-full rounded-xl shadow-2xl"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
