## The problem

Coaches tracking fearless draft in a spreadsheet have to carry each game's picks into the next one. One wrong cell can cost a team a pick. After game 1, neither side should have to remember which champions are gone.

## Approach

The draft rules are pure functions over immutable state: a legal pick returns a new draft, and a refused pick leaves the old one intact. This makes every rule testable without a DOM. There is no backend. When a coach shares a series, its recorded games and Hard Fearless setting go in the URL hash.

## Architecture

- `src/lib/draft.ts` defines the 20-step state machine: whose turn it is, whether to pick or ban, which actions are legal, and how to undo the last one.
- `src/lib/series.ts` records completed games and starts the next draft with the series lockout already applied.
- `src/lib/players.ts` keeps both line-ups in role order and checks picks against each player's pool. An empty pool means no preference.
- `src/lib/share.ts` encodes the series as a versioned URL fragment and validates it when a link is opened.
- `src/lib/summary.ts` renders the recorded games into a standalone 1200×630 SVG card. It is a pure string builder, so the layout is tested without a canvas; the UI rasterises it to PNG through an offscreen image and a canvas.
- `src/App.tsx` is the thin UI layer: it turns clicks into draft actions, displays the board and warnings, and handles the browser's URL, clipboard and file downloads.

## How AI was used

JetBrains AI Assistant (Chat) wrote the summary builder from a written layout spec. The spec pinned the canvas size, every font size, the side-splitting rule and the escaping requirement, so the output could be checked line by line.

Junie wrote the share-link module and its tests, and then drafted this document and the README from the codebase. Its first draft described the summary module as missing because it read the repository before that file existed; the human corrected the attribution and the feature list.

The human developer reviewed every diff and used the test suite as the gate for changes. The summary tests were written from the spec rather than from the implementation, which surfaced three real defects: the subtitle read `2 game(s)`, the red block had no separator from the bans above it, and one escaping case was only correct because a long name got truncated first. The human also fixed a crash found while using the board: a rejected action threw from a reducer inside a `setState` updater, taking down the React tree. The click handler now computes the next draft inside `try` before calling `setDraft`, so it can show the error instead.

## Why this fits Category 2

A coach can use the board for picks and bans, then hand the recorded games to another coach as a link or a summary card. The draft rules, player pools, sharing code and summary renderer are separate modules, so the board can fit into an existing workflow without an account or an application server.

## Limits

There is no persistence beyond the URL. A share link does not save the draft in progress or the player pools. The summary card is export-only: it cannot be reopened in the board. There are no draft timers and no OBS overlay yet.