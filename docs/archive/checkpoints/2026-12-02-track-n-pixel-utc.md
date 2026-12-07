# Checkpoint 2026-12-02: Track N (Quinn/Dev), pixel diff and UTC-today tests

- Branch: `ai/ui-pixel-diff-and-utc-tests`
- Immediate parent: `origin/MM/development`; starting SHA `852581d50fb731a68e95c90351a950557774e94e`
- Intended destination: pull request into `MM/development` (not merged by this track)
- Purpose: (A) DEBT-16 UTC-today tests; (B) pixel/structural diff of V3 vs current captures, docs and tests only.
- Skills used: test-driven-development, verification-before-completion.

## Task A result
- Red first: `tests/e2e-academy-day.test.ts` failed (module missing), then 6 tests pass with `e2e/support/academyDay.ts`.
- Reproduction of the original failure: not reproducible. Under a fake clock of 2026-12-02T19:00Z the full vitest run failed only 2 PGlite tests (parent-messages-inbox, workspace-staff-lifecycle); both pass on the real clock. They depend on database `now()` ordering under a frozen fake Date, not on the UTC day, so they were not changed. Roster-scan and coach-workflows DB tests pass under fake 19:00Z and TZ=Asia/Kolkata (fixed dates).
- e2e: coach-v3-topbar-today, roster-lifecycle, fees-v3 pass with E2E_NOW=2026-11-30T19:00Z (month boundary in the academy zone).

## Task B result
Docs and capture-only tests: `e2e/ui-parity-pixel.spec.ts`, `scripts/ui-pixel-diff.py`, `docs/product/coach-plus/ui-parity/PIXEL_DIFF.md` and `px/`, GAPS.md note, BUILD_LIST.md items 41-54. No Look verdict changed (all stay PARTIAL). No src, acceptance, workflows, ai-org changes.

## Verification
tsc clean; vitest 149 files / 1650 pass (2 expected fail); test:component 46 files / 412 pass; e2e coach-v3-topbar-today, roster-lifecycle, fees-v3 pass (also with E2E_NOW=2026-11-30T19:00:00Z). NOT RUN: full e2e suite, hosted checks, scenario workbook (no feature added).
