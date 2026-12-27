# Coach Plus V4+ — Roadmap with gates (for Claude Code)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: AI-drafted 13 Dec 2026, not separately approved. The founder directed the build. Detailed engineering tasks per wave are in [../../engineering/coach-v4plus/BUILD-PLAN.md](../../engineering/coach-v4plus/BUILD-PLAN.md). Build order is this file, not `BACKLOG.md`.

## 0. Branch tree (BRANCH_MANAGEMENT.md, founder instruction 13 Dec)
```
main
└─ MM/development                    (founder-authorised integration branch)
   └─ v4plus/development               ROOT for all V4+ work (created 13 Dec from MM/development @ 5f5b74fa)
      ├─ v4plus/w0-foundation         docs + P0 engines (this session)
      ├─ v4plus/w1-...                one branch per wave or lane, parent = v4plus/development
      └─ ...
```
Rules: every wave branch is created from the current `v4plus/development`, merges back into it by PR after `npm run check` passes on the branch and again on the merged root. Sync `MM/development` into `v4plus/development` (never the reverse) before each wave, without force-push. `v4plus/development` merges into `MM/development` only at P5, by PR, after gate G+5. `main` only with founder approval (A6).

## 1. What "done" means
Every requirement in [03-MODULE-SPECS.md](03-MODULE-SPECS.md) is Built and tested (dev): acceptance criteria have passing tests with evidence, statuses are honest (PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN), and the V4 suites still pass (`npm run check`, full Playwright). "Ready for production" is never claimed by AI.

## 2. Rules for every wave
1. Test first (`superpowers:test-driven-development`): failing test shown, then passing.
2. Engines are pure (no network, no `Date.now()`; `now` and time zone are inputs). Services fail closed. UI renders loading, empty, error and offline states.
3. All V4+ UI sits behind the flag `personalisedSpace` (see BUILD-PLAN section 3). With the flag off, the V4 app is byte-for-byte the same screens, so locked `e2e/acceptance/**` tests are unaffected. Never edit `e2e/acceptance/**`.
4. Additive database changes only, migration numbers `20261213_1800`–`1899` (lane L9). Applied on `parentplus-dev` only, with checkpoint and read-back (C2, C8).
5. Copy guards (banned sales words, fabrication phrases, contact and child-name guards) run on every pack and template.
6. Independent review (C6) by a fresh agent at each gate. Self-review is never labelled independent.

## 3. Phases and gates
| Phase | Theme | Modules | Depends on |
|---|---|---|---|
| P0 | Foundations: flag, expertise packs (3 launch packs), persona engine, schedule and glance engines, persona table | M1, M4 engine, M5 engine, M16.01–16.04 | none |
| P1 | Aha moment after the first batch | M2, M3, M4 UI, M5 UI, M11, M12, M13, M8 draft, M15 audit | G+0 |
| P2 | Identity and connections | M8 publish, M9, M10 | G+1 |
| P3 | Long-term intelligence | M6, M7, M14, preference learning (1.08), continuity (11.12, 13.09), progressive dashboard (5.08) | G+1 (may run beside P2 on disjoint files) |
| P4 | All 12 packs, language, hardening | 9 more packs, 1.09 language (English + Hindi), performance, a11y, privacy audit, analytics 16.11 | G+2, G+3 |
| P5 | Integration and founder test | merge root into `MM/development`, Vercel preview, founder test rows | G+4 |

### G+0 Foundations
Evidence: pack schema with runtime validation; drawing, phonetics, gymnastics packs pass every copy and safety guard; classifier maps batch names and profile text to expertise (≥ 40 labelled cases, 100% on the labelled set, unknown → generic pack); persona derivation from first batch only; schedule engine covers back-to-back, overlap, weekly load, monthly variation, rhythm, holiday conflict, preparation reuse; glance engine reproduces the concept numbers (3 batches × 3 days × 1 h → 9 per week, 39 average per month, 468 h per 52 weeks); migration validated on a disposable database with RLS owner-only tests; `npm run check` PASS.

### G+1 Aha moment
Evidence: component and browser tests for the first-batch journey with fictional coach "Ananya" (drawing), "Neha" (phonetics), "Arjun" (gymnastics); Today shows hero, next class, Try This, roadmap teaser, page teaser, glance in the order of the concept board, and urgent class work above all of them; every card has empty, loading and error states; flag off = V4 unchanged (full Playwright green); screenshots compared with the concept boards and listed differences recorded; contrast AA for the three themes; physical-safety gate proven for gymnastics. High-risk packs: moved to launch by founder decision 15 Dec ("Block at launch only"); see G+5 (D-V4P-L7-10).

### G+2 Identity and connections
Evidence: page draft built only from approved fields, publish needs Verified profile and explicit action (existing CP rules hold); public page shows theme, avatar, programmes, published timings, FAQ; no child data, contact, address or invented fact can reach it (database whitelist function + unit guards); QR decodes to the published link (round-trip test); card, DP (square, circle-safe), group icon, status (9:16), brochure PDF generated client-side with fictional data; FAQ answers 30+ phrasings per intent correctly and says "not provided" when a field is empty; enquiry reuses visitor requests and reaches the coach inbox; DB tests for anonymous read limits.

### G+3 Long-term intelligence
Evidence: opportunities are labelled "to consider" and never claim demand; simulator labelled illustrative, inputs bounded, rupee formatting correct; saved scenarios owner-only; dismissed suggestions do not return for 30 days; next plan follows the last approved plan; feedback chips follow the session objective and never leave the app.

### G+4 All packs and hardening
Evidence: 12 packs pass guards; Hindi strings for the Phase 1 surfaces; Today renders under 300 ms of engine time on a 20-batch fixture; axe checks clean on V4+ screens; privacy audit of every outbound V4+ string; analytics events carry no child or page text.

### G+5 Integration
Evidence: `v4plus/development` merged into `MM/development` by PR; `npm run check` and full Playwright on the integrated parent; Vercel preview with fictional data; founder test rows added to `docs/product/FOUNDER_TEST_SCRIPT.md`. **Founder reminders before launch (founder, 16 Dec; none of them blocks use):** see [TECH_DEBT.md](../TECH_DEBT.md) "Founder reminders before launch" (sport-pack qualified-coach review with the non-blocking draft notice, native Hindi review, parent-consent legal review, DEBT-21 sign-up rules, launch flag and Production env, FB16 password minimum and Google OAuth client). Pack review checklist: `G1-W2-GATE.md` section 4.

## 4. Status strip (update in SESSION_STATE.md)
`G+0 🛠️ · G+1 ⏳ · G+2 ⏳ · G+3 ⏳ · G+4 ⏳ · G+5 ⏳`
