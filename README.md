# Fearless Draft

Fearless Draft is a League of Legends fearless draft board built for the Cloud9 x JetBrains "Sky's The Limit" 2026 hackathon, Category 2 (Modular Draft Organizer).

**Live demo:** https://fearless-draft-c9.vercel.app/

![Fearless Draft board after game 2: blue and red pick and ban slots filled, 20 champions locked from game 1, and a warning that Nocturne is outside Blaber's pool](./docs/assets/draft-board.png)

Drafting game 2 of a Hard Fearless series — earlier picks are crossed out in the champion grid, and a pick outside a player's pool is flagged instead of blocked:

![Recording game 2: picks and bans filling the board while locked champions grey out and the off-pool warning appears](./docs/assets/demo.gif)

<details>
<summary>Preview the exported 1200×630 coach summary card</summary>

![Coach summary card: every pick and ban for both teams, per game, in a 1200×630 PNG](./docs/assets/summary-card.png)

</details>

## What it does

- Guides both teams through the 20-step draft order: 6 bans, 6 picks, 4 bans, 4 picks.
- Blocks duplicate champions within a game and locks each recorded game's picks for both teams for the rest of the series. Hard Fearless locks earlier bans too.
- Tracks champion pools for a 10-player line-up. A pick outside a player's listed pool triggers a warning, not a block.
- Shares recorded games and the Hard Fearless setting in a link that restores the series.
- Exports the series as a 1200×630 PNG or SVG summary card for a coach's notes.

## Getting started

Use Node 22+ (at least 22.12 on the 22.x line). From the project root:

```sh
npm install
npm run dev
```

To check or build the project:

```sh
npm test        # Run the unit tests
npm run build   # Type-check and build for production
npm run lint    # Run oxlint
```

## Project structure

```text
.
├── docs/assets/  Screenshots and the demo GIF used by this README
├── src/lib/      Draft and series rules, player pools, share-link encoding, summary card
├── src/data/     Champion list and its Data Dragon patch
├── test/         Unit tests for the modules in src/lib/
└── scripts/      Champion data importer and written development specs
```

## Champion data

The board reads its champion list from `src/data/champions.json` and its portrait patch from `src/data/patch.json`. To refetch the pinned Data Dragon data, pipe it into the importer:

```sh
patch=$(node -p "require('./src/data/patch.json').version")
curl -fsSL "https://ddragon.leagueoflegends.com/cdn/${patch}/data/en_US/champion.json" \
  | node scripts/fetch-champions.mjs
```

## Tech

Vite, React 19, TypeScript, Vitest, and oxlint. The board uses plain CSS and React state, with no UI framework or state library.

## Built with JetBrains tools

- IntelliJ IDEA 2026.3. The `.idea/` directory is committed on purpose as evidence of the project setup.
- JetBrains AI Assistant (Chat) wrote `src/lib/summary.ts` from a written layout spec, including the SVG text escaping and the five-column cap.
- Junie wrote `src/lib/share.ts` and `test/share.test.ts`, then drafted this README and `methodology.md` from the codebase.
- The human developer wrote `src/lib/draft.ts`, `src/lib/series.ts`, `src/lib/players.ts`, all UI code, and reviewed every generated diff before committing it. The summary module's tests were written against the spec, not against the implementation, which is how the `2 game(s)` wording and the missing separator line were caught.

## Licence

MIT. See [LICENSE](LICENSE).

## Disclaimer

Champion data and art come from Riot Data Dragon. This project is not affiliated with or endorsed by Riot Games or Cloud9.
