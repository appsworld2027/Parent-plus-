> **Superseded for build order (4 Dec 2026).** It describes the academy-first prototype and allows WhatsApp sharing; founder decisions of 3 and 4 Dec (home tutors, in-app only for child content, voice feedback) override it where they differ. Current build direction: `docs/product/coach-build/00-OPERATING-BRIEF.md`.

# Coach Plus: build instructions for Claude Code

Written 29 Nov 2026. Coach Plus is the new name of the coach app. The parent app stays "Parent Plus".

## Founder direction (29 Nov 2026, in chat)
1. "Go-ahead with recommendations": lead with "Teach your way. We make it visible."; answer "by when" with a teaching plan and dated observations, never child deadlines; coach-shared page before any directory; hand test before changing the pilot.
2. Later the same day: keep prototype and documents in GitHub, rename to Coach Plus, and "Lets not get into any blockers or stages that blocks development such as interviews and all".

So: **interviews and the hand test are not gates.** They are optional and off the build path. Build all slices below without waiting for them. This replaces the staged route and its gates in the earlier plan. The old pilot list is not changed; put each new feature behind a flag so the pilot set can be chosen later.

## How to work without blocking
- **Brainstorming does not wait for approval.** The founder's direction replaces its "user approves the design" step: record the design and the recommended choice (in the slice's `ACCEPTANCE.md` and `DECISIONS_LOG.md`), take it, and continue. The hard gates below stay.
- Skills: use the Superpowers skills in `.claude/skills/` (the SessionStart hook loads `using-superpowers`). Name each skill used.
- Write each slice's `docs/product/<slug>/ACCEPTANCE.md` yourself, take the recommended option, mark it "AI-drafted under founder direction of 29 Nov; not separately approved", then build. Do not wait.
- Open decisions (D-xx): take the recommended option, log it in `docs/product/coach-plus/DECISIONS_LOG.md`, keep it reversible.
- Missing key, account or paid service: do not stop. Build behind an interface with a safe stand-in, list it under "Needs founder" and continue.
- Work on `MM/development` (or task branches merged into it). Fetch first; other sessions build here.
- Repository rules in `AGENTS.md` still apply: tests, scenarios, workbook, founder test row, checkpoint, review by someone other than the builder (record "pending" if unavailable and continue).

## Rules that still apply (updated 30 Nov 2026 to match AGENTS.md Part 1)
Part 1 of AGENTS.md outranks this file: privacy and approval gates are lifted; real child data is not used before launch. Still in force because tools or platforms need them: `main` only through a pull request; no secrets in the repository; no new paid service without the founder's payment; only Supabase `parentplus-dev` (zcgcnycnanqkbdlwojln), never APVerse; `.github/workflows/`, `.ai-org/`, CODEOWNERS and `e2e/acceptance/` change only through a human-requested PR. `founders/prototypes/` stays in place (a visual test reads it).

## Read in this order
0. `BASELINE.json` (approved prototype, reading order, what to do when the product changes) and `reconciliation/AUDIT.md` (what the app really matches, open defects).
1. This file.
2. `prototype/coach-plus-prototype.html` (the intended experience: 14 journey phases; "Coach journeys" button). Sources in `prototype/src/`; rebuild with `bash build.sh`. It is a mock: nothing persists for real, AI/voice/WhatsApp are simulated, and the AI draft is always a clay-art sample. Do not copy its code into the app.
3. `PROTOTYPE_TRACE.md` (every prototype step: built / partly / not built, tests, requirement, older PRD id), then `REQUIREMENTS.md`, `REQUIREMENTS_LOGIN.md` (feature IDs).
4. `COACH_NEEDS_ANALYSIS.md` (why; research input).
**Order of authority:** (1) the latest founder-approved Coach Plus prototype and explicit founder decisions; (2) product requirements reconciled with that prototype; (3) business rules, architecture and technical specifications that stay compatible with it; (4) existing code, tests and workflows. Research analysis is input only. In this file, the founder directions and quoted instructions are tier 1; the rest is tier 2 or 3.
- An explicit founder decision is one the founder stated. Entries marked AI-drafted or not separately approved are tier 2 or 3 and never override the prototype.
- Where the prototype is ambiguous or conflicts with an explicit founder decision, record the conflict in DECISIONS_LOG.md; do not invent a requirement.
- A capability missing from the prototype is not removed for that reason: judge infrastructure, security, accessibility, error handling and backend needs on their own.
- Simulated parts of the mock (AI, voice, WhatsApp, payments) set the intended experience, not the technical method. Platform rules (pull request into main, no secrets, no new paid service) still apply.

## Product rules (tier 2 unless a line quotes the founder)
- Free for coaches. Never make a coach type things only to feed the parent app.
- No rankings, comparisons, child deadlines, scores or diagnoses (ages about 3 to 7).
- AI only drafts. The coach reviews before anything reaches a parent. A failed AI call must leave a manual path.
- One child's private note never reaches another family or another academy.
- Every coach action that affects families reaches families; every alert has a next step.
- Nobody is marked present without the coach's action and save.

## Build order
This table records the 29 Nov slice plan. Where a slice is narrower than the prototype, the prototype is the target (DECISIONS_LOG, baseline v2). A built slice is not parity.

| # | Work | Done when |
|---|---|---|
| 0 | Sync `MM/development`; run `npm run check`, `npm run test:e2e`, `npm run export:web`; confirm the Coach Plus rename (display names only; keep slug, package ID, scheme) | Results recorded; failures fixed; no user-visible "Parent Plus Coach" left |
| 1 | `GAP_TABLE.md`: 30 pilot features and the ideas below as works / partly / missing / not tested, with file or test evidence. Same session, not a gate | Table saved; carry on to 2 |
| 2 | Slice A: quick start + safety card | New coach reaches a first marked class from a short setup; existing safety note is visible to that coach at attendance, and to no parent or other academy |
| 3 | Slice B: teaching path | Coach describes teaching by typing (voice optional later); gets editable draft of 3-4 stages; approves; versions kept; unapproved content invisible to parents |
| 4 | Slice C: one-minute class + share kit | Reuse Spotlight (up to 3 children) and smart attendance; class topics, then up to 3 children with a sign and Tried / With help / On own; class update preview; coach shares by WhatsApp link; no individual child detail in group text |
| 5 | Child card (extend monthly progress report) | The month's attendance, topics and dated observations, one optional home idea, coach approval; only to that child's family; says so when there is too little to report |
| 6 | Parent info sheet + coach-shared page | Page off by default; needs a checked coach profile (1.3-F2); no children, no exact home address; coach can unpublish. Needs its own contract: today's C1.3 "publish" is private. Replace the "Sport" label with a general activity field |
| 7 | Trial request and waitlist | Accepting holds a place and is refused when full; until that is built the app must say no place is held |
| 8 | Flexible fee plans, coach-unwell notice, My Week across academies | Academy data stays separate. My Week changes 2.1-F1: log it. Check workspace candidates 015-021 before designing |
| Later | Public directory | Not now |

Also finish any pilot feature the gap table shows as missing or broken; do Login, roster, classes and attendance fixes before slice B.

## Technical notes (verify in code)
- Teaching path: call AI only from a server function. Create a `PathDrafter` interface with a template-based stand-in so the whole flow works with no AI key; a real model is plugged in when the founder supplies a key and accepts the cost. Never put a key in the app.
- `supabase/candidates/202611180021_learning_context.sql` is an unapplied draft and depends on 015-020. Review it; a smaller additive migration may be better.
- Existing pieces: `src/today/spotlight.ts`, `src/classes/smartDefaults.ts`, `src/reports/`, `src/safety/`, `src/provider/`.
- Every new table: row-level security plus tests showing other academies and unrelated parents are refused. Validate on a disposable database before an additive change to `parentplus-dev`; record each hosted change.

## Needs founder (never blocks building)
AI provider key and its cost; privacy/legal review before real data; Firebase key for native Android push (optional); `/approve` for release; a name or trademark check for "Coach Plus".

## Each time you finish a slice
Update tests, `SCENARIOS.csv` and workbook, `FOUNDER_TEST_SCRIPT.md`, checkpoint and `SESSION_STATE.md`; push; give the founder the Vercel preview link if one exists, what passed, and what was not run.
