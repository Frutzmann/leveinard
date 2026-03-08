# Leveinard — TCG Collection

Single-page Astro app listing all Chansey (Leveinard) Pokémon TCG cards.

## Stack
- Astro (static site)
- TypeScript
- CSS Modules
- API: TCGdex v2 (client-side fetch) — fallback from pokemontcg.io (unreliable)

## Structure
- `/src/components/` — Astro components (CardTable, CardRow, Lightbox, Header)
- `/src/layouts/` — Base layout
- `/src/pages/` — Single index page
- `/src/scripts/` — API fetch logic & types
- `/src/styles/` — Global CSS + CSS Modules

## Color Palette (Chansey-inspired)
- Pink: #F4A4B8
- Pink dark: #E87A9E
- Cream: #FFF5E6
- Background: #FFF0F3
- Text: #3D2C35
