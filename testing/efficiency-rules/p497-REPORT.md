# P497: independent review of the efficiency rules, round two (last)

Reviewed: `ce5f99567..12d1e2771` and what it depends on, 30 Dec 2026. **Verdict: CHANGES** on `12d1e2771`, two blocking points; **both PROVED repaired in `311ab3afd`** (last lines). Points 3 and 4 of P484 are repaired. No product, test or rule file was changed.

## Blocking

1. **A broken form still reaches `pilot/development` unnoticed; the risk P494 names is real, not acceptable.** In `src/v6/extra/Support.tsx` I switched off the question "Leave without saving?" (`useUnsaved(false)`), so a typed safety case is lost on Back.
   - Chosen and passed: types, 45 component files (610 tests), 50 unit files (all but DG-01, see below), and the five chosen browser files that open Support by its button (`settings`, `x_settings`, `seen-offline`, `access.calm-and-offline`, `access.touch-focus`) with `back`.
   - Not chosen and failed: `testing/v6/typed-back.spec.ts`, 3 tests. On the unbroken code it passes. TRACE.csv ties it to `look.ts` and `kit.tsx`, and it opens Support by words. Lost words are blocking by rule C12.
   - It is a class, not one file: `access.big-text`, `v65-bars`, `names-seen` and `states-every` walk through nearly every screen and are left out for most of them, `TodayScreen.tsx` among them.
   - Another approach (E9), not a third repair of the guess: a change that reaches a screen brings every V6 browser test. It brings about 91 of 148 already, on 12 machines; the full run uses 13.
2. **E11 is still not kept.** These get "affected", not everything: `src/v6/more/SafetyNote.tsx` (a child's emergency contact and who may pick up), `src/v6/extra/Support.tsx` (safety cases), `src/workshops/WorkshopsCard.tsx` (enrols a child), `src/menu/SpeakLauncher.tsx` (sends a voice note about children), `src/v6/identity/actions.ts` (keeps children's names off the public page and files).
   - Cause: `KEEPS` knows only attendance, fees and waiting-list code by name; these files save or guard through other services.
   - Safe form: a file that imports a value (not a type) from a file that E11 covers brings everything. One step up that is 133 of the 424 app files that E11 does not cover today.
   - No leak shown here: with the children's names ignored in `actions.ts`, the chosen `share-files.spec.ts` failed 6 times. The rule is broken, not the app.

## Passed

- Point 1, P484's proof: with the touch area of "Close help" at 0, `v64-touch.spec.ts` is chosen and fails twice. Third break of mine, `src/v6/shell/lanes/growth.ts` without its words: the chosen `first-words.test.ts` failed 4 times.
- Point 3: every push has a group per commit, so no waiting run of a merge is cancelled. `ready-to-merge` is strict, no check was removed or renamed, a pull request into main always runs everything; a push to main is spared only after a full run of the same content.
- Point 4: "yes" only for `behind_by` exactly 0. An error, null, an empty answer, "0" as text, false and -1 all mean run. GitHub's real answers for #983 and #985 have the expected form.
- Assertions: none weakened. AF-09 and AF-14 use another file because `receipt.ts` now brings everything; the ci-plan fixtures only gained a row.

## Run and NOT RUN

PASS: `ci-plan`, `affected-tests`, `ci-workflows-protected` (65 tests), `check:docs`. DG-01 failed only in my trial copies, which hold no Git folder. NOT RUN: the full run, `check:gate`, the other chosen browser files for the Support break (none names Support), GitHub's own behaviour with quick merges. Phone-tested and coach-tested: not applicable.

## Proof of the repair, `311ab3afd` (these two points only)

PROVED, 1: `Support.tsx` brings everything; `HelpWindow.tsx`, not E11, brings all 148 V6 files on 13 parts, `typed-back` among them. PROVED, 2: the five files and six more of my choice bring everything; the TypeScript parser found no value import of an E11 file in the 233 files left (611 looked at). Tests removed belong to removed code. 86 tests in 5 files pass. NOT RUN: browser tests, GitHub.
