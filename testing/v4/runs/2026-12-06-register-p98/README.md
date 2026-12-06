# V4 register re-derivation (P98, lane L7, 6 Dec 2026)
Command: `node testing/v4/tools/derive-register.mjs --run --run-dir testing/v4/runs/2026-12-06-register-p98` (local Chromium via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`), at `ai/v7-g7-card-20261206` @ 5df3f90 (MM/development with #312 merged plus PR #316).
Result: 44 PASS, 2 BLOCKED (S-15, S-30: other lanes), 0 FAIL, 0 NOT RUN. S-06, S-27, S-28 and S-42 are now PASS (were BLOCKED-BY P44 at 8c6c805).
Note: PR #216 deleted `s05-talk-path.test.ts`; the independent S-05/S-06 suites (`testing/v4/unit/teachingpath`, `testing/v4/db/teaching-path`, `testing/v4/e2e/S-05-browser.spec.ts`) supersede it (recorded in the S-05 and S-06 notes).
