# G+5 Integration: evidence plan

Status: AI-drafted 16 Dec 2026 by lane P207 (role Dev), not separately approved. Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md) section "G+5 Integration". Input: [G4-VERDICT.md](G4-VERDICT.md) (condition C-3). **This plan lists what must be shown; it is not a verdict.** A fresh independent reviewer (C6) records PASS or FAIL per row.

## 1. In one paragraph (for the founder)
G+5 asks whether the whole V4+ build, merged with the V4 app, still works and is ready to be shown to you on a preview. Two kinds of evidence exist. Machine evidence (the full test gate, the whole browser suite with the V4+ switch off and on) is run by one script, `scripts/g5-evidence.sh`, which prints PASS, FAIL or NOT RUN for each item and never hides a gap. Human evidence (you opening the preview, a native Hindi reader, a real phone, a qualified coach) cannot be run by a script; each stays NOT RUN until a person records it. The three high-risk physical packs (gymnastics, skating, martial arts) are now held by the app itself for real families until a qualified coach's name and date are recorded (B5, launch blocker only; building and the preview with fictional data are not blocked).

## 2. What changed for C-3 (B5 enforcement)
| Item | Fact |
|---|---|
| Flag | `review.reviewRequired: true` is now on gymnastics, skating and martial arts (gymnastics was missing). Test: `tests/v4plus/g5-signoff.test.ts`. |
| Record | `COACH_SIGNOFFS` in `src/curriculum/signoff.ts`: `{ <packCode>: { name, date } }`. **Empty on purpose**: a sign-off is recorded only when a real qualified coach reviews the pack ([G1-W2-GATE.md](G1-W2-GATE.md) section 4 checklist). Name 2+ characters, date a real `YYYY-MM-DD`; anything else counts as missing. |
| Switch | `REAL_FAMILIES_ENABLED = false` (same file). Every build, preview and test today runs with it false, so **nothing is held and behaviour is unchanged**. Flip it to true only at launch. |
| Enforcement | `packReleaseState(pack, opts)` decides. `getPack(code, opts)` returns the general pack for a held pack; `resolveCurriculum(req, opts)` returns no plan and a `held` state. Fail closed: no record, blank name, bad date or unreadable review on a physical pack = held. |
| In-app state | The held state carries English fallback text and two keys for the strings owner (P203, `src/identity/strings.ts`): `pack.awaitingSignOff.title` ("Waiting for a qualified coach to review this subject") and `pack.awaitingSignOff.body`. Screens render `held.title` and `held.body` today and switch to the keys when the strings land. **Open follow-up:** studios and Today do not yet draw this state (they never call the option, because real families are off); the integrator should wire `held` into the plan studio card before launch. |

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

## 4. Launch blockers (not G+5 build blockers; each must be PASS before any real family)
| ID | Blocker | Needs | Today |
|---|---|---|---|
| B5a | B5 enforcement works | `tests/v4plus/g5-signoff.test.ts` | PASS in code |
| B5b | B5 sign-off recorded for gymnastics, skating, martial arts | a qualified coach reads each pack ([G1-W2-GATE.md](G1-W2-GATE.md) section 4), then a `COACH_SIGNOFFS` entry (name, date) is merged by PR | **FAIL (open blocker)**: the record is empty. The script prints FAIL until all three exist; that is the intended signal, not a defect |
| B1 | Native Hindi review (1.09): 10 keys, 2 headline pairs, plus F1 `share.pageInvite` | founder or a native speaker; `G5_CONFIRM_HINDI` | NOT RUN |
| B2 | 15.07 reminders as real browser push | a real browser with a real push subscription; `G5_CONFIRM_PUSH` | NOT RUN |
| B3 | 16.06 phone photo upload and re-encode | a real phone; `G5_CONFIRM_PHOTO` | NOT RUN |
| B4 | DEBT-21 reminders (S-01 T25/T26, S-45 T7/T23, launch-only) | the launch-only tests run against a real environment; `G5_CONFIRM_DEBT21` | NOT RUN |

Also carried from G+4, decide at launch and not scripted: R4 (push batch names), R2 (10k cap), C-2 real-browser axe, device timing.

## 5. How to run
`./scripts/g5-evidence.sh` (logs go to a temp folder, or set `G5_LOGDIR`). Optional: `G5_PREVIEW_URL`, `G5_SKIP_SLOW=1`, `G5_CONFIRM_<ID>`. Exit 0 only when no item is FAIL; **it exits 1 while B5b is open**, and NOT RUN items never turn into PASS on their own. The script is read-only: no hosted change, no secrets, no writes outside the log folder.

## 6. Order of work for the integrator
1. Merge `MM/development` into `v4plus/development` (never the reverse); `npm run check`.
2. PR `v4plus/development` into `MM/development`; CI green; run `scripts/g5-evidence.sh` on the PR head and attach the output.
3. Build the preview of that exact commit; founder runs the E5 rows; record E6.
4. Independent review writes `G5-VERDICT.md` (PASS or FAIL per row, B-rows listed as launch blockers).
5. Launch path only after every B row is PASS and the founder approves `main` (A6).
