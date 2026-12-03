# Methodology — Fearless Draft Organizer

## 1. The Coaching Problem

In Bo3 and Bo5 **Fearless Draft** series, League of Legends coaches lose preparation speed to fragmented spreadsheets. Tracking 10 to 40 locked champions across games, remembering which side each team played, adjusting for flex picks, and noticing when an opponent's champion pool is running dry by Game 4–5 creates high cognitive load under 30-second draft timers.

## 2. Architecture & Design Approach

Fearless Draft is engineered as a fast, zero-backend coaching board (~85 kB gzipped JS) with strict separation between pure domain logic (`src/lib/`) and presentation (`src/App.tsx`):

* **Deterministic Rule Engine (`draft.ts`, `series.ts`, `players.ts`):** Enforces the official 20-step tournament order (6 bans, 6 picks, 4 bans, 4 picks), prevents in-game duplicates, locks prior games' picks (and bans in Hard Fearless), and flags off-pool picks as non-blocking warnings so coaches retain full control.
* **Pro-Play Intelligence (`comp.ts`, `depletion.ts`, `adapters.ts`):**
  * Maps all **173 Patch 16.23.1 champions** to accurate competitive/SoloQ roles, damage profiles (`AD` / `AP` / `MIXED` / `UTILITY`), and composition tags (`engage`, `frontline`, `poke`, `scaling`, `pick`, `peel`).
  * Computes **Fearless Pool Pinch Radar** live across all 10 players to highlight target-ban vulnerabilities (e.g., an opposing bot laner with 0 comfort picks remaining by Game 4).
  * Supports **Side Swap** between games (moving 5-player line-ups with their team) and **Flex Pick Role Swap** (swapping two picks on the same side without breaking draft order).
* **Multi-Series Workflow & Sharing (`workspace.ts`, `share.ts`, `summary.ts`):**
  * Persists multiple scrim/playoff workspaces in `localStorage` with per-game **Coach Notes**, **What-If Branching** (forking a series from any recorded game to test alternate draft trees), and JSON import/export.
  * Encodes recorded series into URL hashes (`v1.` base64url) for instant link sharing and generates **1200×630 SVG/PNG coach summary cards** with zero server dependency.

## 3. Verification & Spec-Driven AI Workflow

Every domain module is covered by automated **Vitest** unit and regression tests alongside **oxlint** and strict TypeScript checks, enforced automatically via GitHub Actions (`.github/workflows/ci.yml`).

Rather than blindly accepting AI-generated code, we paired **IntelliJ IDEA 2026.3**, **JetBrains AI Assistant**, and **Junie** with strict test specifications:
1. Writing tests against written specs caught subtle defects (such as `2 game(s)` pluralization and missing divider lines in `summary.ts`, and a pinch-priority tie-break bug in `demoPresets.ts` caught by `test/depletion.test.ts`).
2. Adding a full-dataset regression test in `test/comp.test.ts` permanently guarantees 100% key parity between `CHAMPION_META` and Riot Data Dragon's `champions.json`.


