# Best AI-Powered Workflow Story — Building Fearless Draft with JetBrains Tools

**Project:** Fearless Draft (Cloud9 x JetBrains "Sky's The Limit" 2026 — Category 2)  
**Tools used:** IntelliJ IDEA 2026.3 · JetBrains AI Assistant · Junie (AI Coding Agent)  
**Live demo:** https://fearless-draft-c9.vercel.app/

## How JetBrains AI Accelerated the Build

Instead of letting an AI agent rewrite the entire repository in one uncontrolled pass, I treated **IntelliJ IDEA**, **AI Assistant**, and **Junie** as specialized teammates operating under strict file boundaries and Vitest verification gates.

### 1. Spec-First SVG Summary Engine (JetBrains AI Assistant)
To export clean `1200×630` coach summary cards without heavy charting libraries, I wrote a layout specification and used **JetBrains AI Assistant** inside IntelliJ IDEA to generate `src/lib/summary.ts` (handling XML escaping, responsive multi-game column widths, and the 5-game cap). Writing unit tests directly against the spec — not the implementation — immediately caught two subtle defects (`2 game(s)` wording and a missing blue/red separator line) before shipping.

### 2. URL-Safe Series Encoding & Docs (Junie)
**Junie** authored `src/lib/share.ts` and `test/share.test.ts` for canonical base64url hash encoding/decoding with strict schema validation, then synchronized `README.md` with the live codebase.

### 3. Surgical Bug Fixing Under Strict Assertions (Junie)
When building the one-click **Cloud9 vs Team Liquid Bo5 Demo** (`Game 4` state), Vitest failed in `test/depletion.test.ts`:
* **Failure:** `AssertionError: expected 'c9-bot' to be 'tl-bot'`
* **Root cause:** Both ADCs had 0 remaining comfort picks after 3 games, creating a tie where `c9-bot` sorted ahead of `tl-bot`.
* **Workflow:** I scoped Junie strictly to `src/data/demoPresets.ts` and instructed it **not** to weaken the test assertion. Junie adjusted Zven's comfort pool so Yeon (`tl-bot`) became the unambiguous #1 critical pinch target, then verified the fix with `vitest` and `vite build`.

![Vitest failure caught before Junie fix](./assets/workflow-01-fail.png)


### 4. Eliminating a 173-Champion Role Filter Bug with Regression Tests (Junie)
During live testing, non-support champions (`Akshan`, `Garen`, `Fizz`, `Darius`, `Master Yi`) leaked into the `SUP` filter because unmapped champions fell back to all 5 roles and casing mismatched Data Dragon IDs (e.g. `LeBlanc` vs `Leblanc`). I gave Junie a scoped prompt referencing `src/data/champions.json` (Patch 16.23.1) to:
1. Map all **173 champions** with exact Data Dragon IDs and accurate roles/damage/tags in `src/lib/comp.ts`.
2. Fail closed (`false`) for unmapped IDs.
3. Add a permanent regression test in `test/comp.test.ts` asserting 100% key parity between `champions.json` and `CHAMPION_META`.

## Key Takeaway

Pairing **IntelliJ IDEA's diff review + integrated Terminal** with tightly scoped **Junie** prompts and **spec-driven Vitest tests** let a solo developer ship a pro-ready coaching tool with automated GitHub Actions CI, zero lint warnings, and zero broken regressions — while keeping AI edits small, auditable, and fast.
