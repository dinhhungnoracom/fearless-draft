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

### 5. A CSS Selector Collision Caught by Measurement, Not by Eye (Junie)

**The bug.** Every filled pick slot printed the champion name and the role label in the same place — `Vayne` and `TOP` rendered as one unreadable smear. Empty slots look correct (`3 · MID`), so the defect only appeared *after* a champion was picked, which is why it survived several days of manual testing.

**How it was found.** Rather than describing the symptom, I measured it. A Node script drove Chrome over the DevTools Protocol: load the app, click **Load C9 Bo5 Demo**, ban six champions, pick one, then dump `getBoundingClientRect()` and `getComputedStyle()` for every element inside the slot. The two spans came back with *identical* geometry — `x=144, y=368.8, w=104.6, h=18`, both `position: absolute; inset: 86.59px 0 0 0` — proving they were painted in the same box rather than merely looking tight. That pointed straight at `src/App.css`, where a rule written for the name bar also matched the new role tag:

```css
.slot span:not(.slot-empty) { position: absolute; inset: auto 0 0 0; … }
```

**The prompt.** I gave Junie the measurement and the root cause I had already isolated, not a description of the symptom:

> `.slot span:not(.slot-empty)` also captures the new `<span className="slot-role-tag">` in each pick slot, so the role label inherits `position:absolute; inset:auto 0 0 0` and paints exactly on top of the champion name (both rects: x=144, y=368.8, w=104.6, h=18). Exclude it with `:not(.slot-role-tag)`, then in `src/enhancements.css` give `.slot-role-tag` `position:absolute; top:4px; left:4px; margin-left:0`.

**The fix.** One selector change in `src/App.css` (+1/−1) and four lines in `src/enhancements.css` (+4/−1) moved the role label into a chip in the slot's top-left corner. No JavaScript changed.

**Verification.** Junie reported that browser automation was unavailable in its session, so it did **not** claim a visual pass — it verified the selector and the build only. I re-ran the same CDP script against the shipped build: the name now sits at `y=368.8` and the chip at `y=286.2` in all five slots, with zero rectangle intersection. The before/after pair below is that script's output.

![Before and after: the role label painted over the champion name, then moved to a corner chip](./assets/bug-01-slot-overlap.png)

### 6. Making the Exported Card Fit Its Own Canvas (Junie)

**The bug.** The exported 1200×630 coach card clipped its own heading mid-word: `LTA Playoffs Prep — Cloud9 vs Team Liquid (Game 4 State) (C…`.

**How it was found.** `App.tsx` assembled the card title as `seriesTitle + " (" + blue + " vs " + red + ")"`. For the demo preset that is an 80-character string. Measuring it with `CanvasRenderingContext2D.measureText` at `700 40px` gave **1579 px** against **1152 px** of usable card width — a 427 px overflow — while `buildSummarySvg()` drew the heading as a single `<text font-size="40">` with no fitting step at all.

**The prompt.** Scope stayed narrow: fit the title inside `WIDTH − 2 × TITLE_X` in `src/lib/summary.ts` (40 → 36 → 32 → 28 px, then Unicode-safe ellipsis), stop `App.tsx` from appending a duplicate `(A vs B)` when the series title already contains both team names, and add a regression test built on an 80-character title.

**The fix.** Junie implemented measured title sizing, Unicode-safe truncation and a conservative no-canvas fallback, and kept the untruncated string in the SVG `<title>` element so the full heading survives in the file's metadata while only the visible line shrinks. In its notes it cited JetBrains AI's **Modern Web Guidance** rule `single-line-overflow` — *keep the full text in the DOM and only adapt how it renders* — as the reason for that split, rather than shrinking the words themselves. Five files changed in one 7 m 26 s turn.

**Verification.** `summary.test.ts` grew by eight cases (+102/−2) covering title width, truncation, XML escaping, the no-canvas fallback and suffix handling, taking the suite from 59 to 67 passing tests, with `npm run lint`, `npm run build` and `git diff --check` clean. I then re-exported the card from the running app and read the pixels back: the heading now ends at `x=1049`, inside the `1152` px limit, with 103 px to spare.

![Before and after: the exported card heading overflowing the frame, then fitted inside it](./assets/bug-02-card-title.png)

![Junie's scoped prompt and its 7 m 26 s result in the IntelliJ IDEA chat panel](./assets/workflow-02-junie-fix-prompt.png)

![Junie's change list and verification report, including the Modern Web Guidance single-line-overflow rule it applied](./assets/workflow-03-junie-fix-verify.png)

**Why these two cases belong in a workflow story.** Each defect was reported as a measurement rather than an opinion; each prompt named the exact files Junie was allowed to touch; and each fix came back with the tests that would fail if the bug ever returned. The agent never had to guess what "looks broken" meant, and I never had to audit a 300-line rewrite to accept a two-line change.

## Key Takeaway

Pairing **IntelliJ IDEA's diff review + integrated Terminal** with tightly scoped **Junie** prompts and **spec-driven Vitest tests** let a solo developer ship a pro-ready coaching tool with automated GitHub Actions CI, zero lint warnings, and zero broken regressions — while keeping AI edits small, auditable, and fast.
