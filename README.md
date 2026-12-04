# Fearless Draft

<p align="center"><img src="./docs/assets/logo-full.png" alt="Fearless Draft logo" width="260" /></p>

Fearless Draft is a League of Legends fearless draft board built for the Cloud9 x JetBrains "Sky's The Limit" 2026 hackathon, Category 2 (Modular Draft Organizer).

**Live demo:** https://fearless-draft-c9.vercel.app/

**AI workflow story:** [How this project was built with IntelliJ IDEA, JetBrains AI Assistant and Junie](./docs/AI_WORKFLOW_STORY.md)


![Cloud9 vs Team Liquid game 4 draft board with AD/AP comp bars, side swap, flex role tags, and coaching controls](./docs/assets/draft-board.png)

The Fearless Pool Pinch Radar highlights depleted player pools alongside role and pool filters and champion lock-origin and flex badges:

![Fearless Pool Pinch Radar with role and pool filters and G1 B, G2 R, G3 B, and FLEX badges on the champion grid](./docs/assets/pinch-radar.png)

Drafting game 2 of a Hard Fearless series — earlier picks are crossed out in the champion grid, and a pick outside a player's pool is flagged instead of blocked:

![Recording game 2: picks and bans filling the board while locked champions grey out and the off-pool warning appears](./docs/assets/demo.gif)

<details>
<summary>Preview the exported 1200×630 coach summary card</summary>

![Coach summary card: every pick and ban for both teams, per game, in a 1200×630 PNG](./docs/assets/summary-card-2.png)

</details>

## What it does

- Guides both teams through the 20-step draft order: 6 bans, 6 picks, 4 bans, 4 picks.
- Blocks duplicate champions within a game and locks each recorded game's picks for both teams for the rest of the series. Hard Fearless locks earlier bans too.
- Tracks champion pools for a 10-player line-up. A pick outside a player's listed pool triggers a warning, not a block.
- Shares recorded games and the Hard Fearless setting in a link that restores the series.
- Exports the series as a 1200×630 PNG or SVG summary card for a coach's notes.
- **Load C9 Bo5 Demo** opens a game 4 state with 30 locked champions and live pinch alerts in one click. The **Fearless Pool Pinch Radar** ranks players running critically low on comfort picks; champion badges show lock origins (`G1 B / G2 R / G3 B`) and `FLEX` picks.
- **Side Swap** swaps blue and red line-ups with their teams between games; **Flex Pick Role Swap** swaps roles by clicking two picks on the same side; and the **AD/AP Damage Split & Comp Analyzer** updates in real time.
- Filters all 173 Patch 16.23.1 champions by role (`TOP / JGL / MID / BOT / SUP`), with Active Player Pool and Hide Locked toggles and `Enter` quick-lock search. Choose Live Scrim Mode with a 30-second timer or Prep Mode.
- Saves multiple series in a **Coach Workspace** in `localStorage`, with per-game **Coach Notes**, **What-If Branching** from any recorded game, and workspace JSON import/export.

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
├── .github/workflows/ci.yml  Automated lint, unit tests, and production build CI
├── docs/assets/              Brand logo, UI screenshots, workflow GIF, and exported summary cards
├── src/lib/                  Draft and series rules, player pools, comp analyzer, pool depletion radar,
│                             workspace and branching, adapters, share-link encoding, and summary card
├── src/data/                 Pinned Data Dragon champion list, patch version, and C9 Bo5 demo preset
├── test/                     Vitest unit and regression suites for src/lib/ and all 173 champion roles
└── scripts/                  Champion data importer and written development specs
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
- Junie wrote `src/lib/share.ts` and `test/share.test.ts`, then drafted this README and `methodology.md` from the codebase. It also fixed a Vitest tie-breaking failure in `src/data/demoPresets.ts` against `test/depletion.test.ts` without weakening the assertion, mapped all 173 Patch 16.23.1 champions with regression tests in `src/lib/comp.ts` and `test/comp.test.ts`, and integrated the brand logo and favicon in `src/App.css` and `index.html`.
- Junie also fixed, in two further scoped turns, a CSS selector collision that printed the role label on top of each picked champion's name, and made the exported 1200×630 summary card fit its own heading. Both are documented with before/after evidence in `docs/AI_WORKFLOW_STORY.md`.

- The human developer wrote `src/lib/draft.ts`, `src/lib/series.ts`, `src/lib/players.ts`, and the core UI code, and reviewed every generated diff before committing it. The summary module's tests were written against the spec, not against the implementation, which is how the `2 game(s)` wording and the missing separator line were caught.

## Licence

MIT. See [LICENSE](LICENSE).

## Disclaimer

Champion data and art come from Riot Data Dragon. This project is not affiliated with or endorsed by Riot Games or Cloud9.
