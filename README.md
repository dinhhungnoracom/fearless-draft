# Fearless Draft

A draft board for League of Legends **Fearless Draft**: within one BO3/BO5 series a
champion that was picked in an earlier game cannot be picked again. Coaches track
this in spreadsheets today, and one wrong cell costs a pick.

Built for the **Cloud9 × JetBrains "Sky's The Limit" 2026** hackathon, Category 2.

## Status

Day 2 of the sprint. The draft core works: the standard 20-step competitive
order (6 bans, 6 picks, 4 bans, 4 picks), click a champion to apply the current
action, undo one step or reset the whole draft. 10 unit tests cover the order,
turn assignment, duplicate and lockout refusals, undo and series lockout.

Next: fearless lockout across a BO3/BO5 series, player pools, share links and
PNG export — see [`../ke-hoach-7-ngay.md`](../ke-hoach-7-ngay.md).

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, 10 tests on the draft state machine
npm run build    # type-check + production build
npm run preview  # serve the build on :4173
```

Requires Node 20+ (developed on Node 24).

## Data

Champion list is generated from Data Dragon at build-prep time and committed as
`src/data/champions.json`; portraits load from the Data Dragon CDN at runtime, so
no API key and no rate limit. Patch is pinned in `src/data/patch.json`.

Regenerate after a patch:

```bash
curl -s https://ddragon.leagueoflegends.com/cdn/16.23.1/data/en_US/champion.json \
  | node scripts/fetch-champions.mjs 16.23.1
```

## Licence

MIT — see [LICENSE](LICENSE). Champion names and artwork belong to Riot Games.
Not affiliated with Riot Games or Cloud9.
