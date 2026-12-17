# G+5 Integration: evidence plan

Status: AI-drafted 16 Dec 2026 by lane P207 (role Dev), not separately approved. Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md) section "G+5 Integration". Input: [G4-VERDICT.md](G4-VERDICT.md) (condition C-3). **This plan lists what must be shown; it is not a verdict.** A fresh independent reviewer (C6) records PASS or FAIL per row.

## 1. In one paragraph (for the founder)
G+5 asks whether the whole V4+ build, merged with the V4 app, still works and is ready to be shown to you on a preview. Two kinds of evidence exist. Machine evidence (the full test gate, the whole browser suite with the V4+ switch off and on) is run by one script, `scripts/g5-evidence.sh`, which prints PASS, FAIL or NOT RUN for each item and never hides a gap. Human evidence (you opening the preview, a native Hindi reader, a real phone) cannot be run by a script; each stays NOT RUN until a person records it. The three sport packs (gymnastics, skating, martial arts) work for everyone and show a visible draft notice until a qualified coach reviews them; that review is a founder reminder, not a gate.

## 2. Sport packs: usable by everyone, with a draft notice (founder directive, 16 Dec 2026)
This replaces the earlier B5 sign-off gate (C-3 of [G4-VERDICT.md](G4-VERDICT.md)). Gymnastics, skating and martial arts are **fully usable by every coach**; nothing is held, disabled or hidden, and no consent step blocks use or discovery. A visible, non-blocking notice reads: "Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children." All content safety guards stay as they were (supervision lines, age band, equipment, gated skills).
| Item | Fact |
|---|---|
| Flag as data | `review.reviewRequired: true` on gymnastics, skating and martial arts; it only decides whether the notice shows. |
| Decision | `packReleaseState(pack)` in `src/curriculum/releaseNotice.ts` always returns `usable: true` plus `notice` and the text for a flagged pack. No switch, no sign-off record, no fail-closed path. |
| Strings | `pack.draftNotice` (English founder wording; Hindi machine draft, listed in `NEEDS_NATIVE_REVIEW`). |
| Where it shows | `DraftNotice` (`src/ui/DraftNotice.tsx`, polite status, not a button) on the plan studio, the personalised Today, and the sharing studio (`packCode` prop). Tests: `tests/v4plus/g5-draft-notice.test.ts`, `tests/component/v4plus-g5-notice.test.tsx`. |
| Founder reminder | The qualified-coach review is no longer a gate. It is tracked as a reminder in [TECH_DEBT.md](../TECH_DEBT.md), "Founder reminders before launch" (section added by P230). When a coach has reviewed a pack, remove its `reviewRequired` flag and the notice goes away. |
| Open follow-up | Host mounts of the sharing studio should pass `packCode` (default shows no notice). |

## 3. Evidence list (what the reviewer needs)
Run on the **integrated parent** (the branch that is `v4plus/development` merged into `MM/development`, as a PR head), after that PR's own CI is green. `G5_SKIP_SLOW=1` skips E1 to E3 for a quick look only; a G+5 verdict needs them run.

| ID | Evidence | How | PASS means |
|---|---|---|---|
| E1 | Full `npm run check` on the integrated parent | `npm run check` (typecheck, unit, component, docs links, V4 and V4+ registers) | exit 0; the count of tests is quoted from the output |
| E2 | Full Playwright, `personalisedSpace` **off** | `npx playwright test --trace off` | V4 unchanged; locked `e2e/acceptance/**` untouched and green (known pre-existing skips listed, not hidden) |
| E3 | Full Playwright, `personalisedSpace` **on** | `npx playwright test -c testing/v4plus/e2e/playwright.config.ts --trace off` | all V4+ specs green |
| E4 | Vercel preview of the exact integrated commit, fictional data | `G5_PREVIEW_URL=<url>`; build the preview with `scripts/ensure-vercel-preview.sh` (`ENSURE_SHA`, `ENSURE_REF`) | URL answers 200; a human confirms the commit id and that only fictional data shows |
| E5 | Founder test rows exist | rows for V4+ in `docs/product/FOUNDER_TEST_SCRIPT.md` | at least one V4+ row, each with fictional sample data, expected result and one failure or empty case |
| E6 | Founder ran the rows on the preview | `G5_CONFIRM_FOUNDER_ROWS_RUN="<date, who, result>"` | recorded by the founder; otherwise NOT RUN |
| E7 | Hosted state read back | `parentplus-dev` migration list and the `202612151970_overview_summary` function, read-only; `G5_CONFIRM_HOSTED="<what was read, date>"` | read back matches the repository; the script itself makes no hosted call. Applying anything needs the C2 checkpoint first |

## 4. Launch items (not G+5 build blockers)
| ID | Item | Needs | Today |
|---|---|---|---|
| N1, N2 | Draft notice shows and blocks nothing | the two test files in section 2 | PASS in code |
| R1 | Founder reminder: qualified-coach review of the three sport packs | see [TECH_DEBT.md](../TECH_DEBT.md) "Founder reminders before launch"; `G5_CONFIRM_COACH_REVIEW` | NOT RUN (a reminder, never a FAIL) |
| B1 | Native Hindi review (1.09): 10 keys, 2 headline pairs, F1 `share.pageInvite`, `pack.draftNotice` | founder or a native speaker; `G5_CONFIRM_HINDI` | NOT RUN |
| B2 | 15.07 reminders as real browser push | a real browser with a real push subscription; `G5_CONFIRM_PUSH` | NOT RUN |
| B3 | 16.06 phone photo upload and re-encode | a real phone; `G5_CONFIRM_PHOTO` | NOT RUN |
| B4 | DEBT-21 reminders (S-01 T25/T26, S-45 T7/T23, launch-only) | the launch-only tests run against a real environment; `G5_CONFIRM_DEBT21` | NOT RUN |

Also carried from G+4, decide at launch and not scripted: R4 (push batch names), R2 (10k cap), C-2 real-browser axe, device timing.

## 5. How to run
`./scripts/g5-evidence.sh` (logs go to a temp folder, or set `G5_LOGDIR`). Optional: `G5_PREVIEW_URL`, `G5_SKIP_SLOW=1`, `G5_CONFIRM_<ID>`. Exit 0 only when no item is FAIL; a NOT RUN item (including the founder reminder R1) never fails the script, and NOT RUN items never turn into PASS on their own. The script is read-only: no hosted change, no secrets, no writes outside the log folder.

## 6. Order of work for the integrator
1. Merge `MM/development` into `v4plus/development` (never the reverse); `npm run check`.
2. PR `v4plus/development` into `MM/development`; CI green; run `scripts/g5-evidence.sh` on the PR head and attach the output.
3. Build the preview of that exact commit; founder runs the E5 rows; record E6.
4. Independent review writes `G5-VERDICT.md` (PASS or FAIL per row, B-rows listed as launch blockers).
5. Launch path only after every B row is PASS and the founder approves `main` (A6).

## 7. G+5 evidence run (P199, 17 Dec 2026, AI-drafted; the independent verdict is still to be recorded by a fresh reviewer)
Integrated root `v4plus/development` @2f1b925c (the later commits up to 78374dbc change only DATABASE_CHANGES.md and SESSION_STATE.md). Sync PR root into `MM/development`: #615.
| Item | Result |
|---|---|
| Full `npm run check` | PASS, exit 0: 530 unit files / 5876 tests + 2 expected fail; 264 component files / 1901 tests; check:docs 0 problems; both registers OK |
| v4plus Playwright (flag default on) | PASS 75 of 75 |
| Root Playwright with the kill switch (`EXPO_PUBLIC_PERSONALISED_SPACE=off` set by `playwright.config.ts`), incl. locked acceptance | PASS 676 passed, 3 skipped (pre-existing), 0 failed |
| Preview redeployed from root | READY, `dpl_9D1kcozzda9gaAxUPGYeabLP3QP5` @2f1b925c; stable alias `parent-plus-varcel-git-v4plus-development-appsworld2027.vercel.app` (Vercel-protected); `EXPO_PUBLIC_PERSONALISED_SPACE` unchanged (preview scope only) |
| Hosted DB | Not touched by this run (FB16 S3 candidate applied earlier by P219, see DATABASE_CHANGES) |
| NOT RUN | real phone and device timing, perf budgets (need PERF_DIST export), native Hindi review, real-browser push (15.07), phone photo check (16.06), hosted QA workflow (needs a QA preview built with env=off for the acceptance run), full check on the exact head after #593 beyond the integrated run above |
| Fresh independent G+5 verdict | NOT YET RECORDED: a fresh reviewer (not P199) must read this section, re-run `scripts/g5-evidence.sh` and record PASS/FAIL |
Founder items are in `docs/product/TECH_DEBT.md` "Founder reminders before launch" and `FOUNDER-ONLY-TESTS.md`. No release PR to `main` was opened (founder has not asked).
