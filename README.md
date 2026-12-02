# Fearless Draft

A draft board for League of Legends **Fearless Draft**: within one BO3/BO5 series a
champion that was picked in an earlier game cannot be picked again. Coaches track
this in spreadsheets today, and one wrong cell costs a pick.

Built for the **Cloud9 × JetBrains "Sky's The Limit" 2026** hackathon, Category 2.

## Status

Day 3 of the sprint. A full series works: play a game through the 20-step
competitive order, start the next game and everything picked earlier is locked.
**Hard Fearless** also locks champions that were banned. The series bar shows the
games played, how many champions are locked and how many are still draftable.

18 unit tests cover the draft order, turn assignment, duplicate and lockout
refusals, undo, series recording and the difference between fearless and hard
fearless.

Next: player pools, share links and PNG export — see
[`../ke-hoach-7-ngay.md`](../ke-hoach-7-ngay.md).

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, 18 tests on the draft and series logic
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
