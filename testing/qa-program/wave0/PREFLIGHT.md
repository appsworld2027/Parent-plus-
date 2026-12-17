# W0 PREFLIGHT (Preflight engineer, 16 Dec 2026)

Target: `origin/MM/development` = `2182887143fd5542d46e2b007b7467a763a48b17` ("Merge pull request #576: sync v4plus/development into MM/development", 16 Dec 2026 17:10 IST). Read-only checks; no hosted data written; no secrets recorded.

## Verdicts
| # | Item | Verdict |
|---|---|---|
| 1 | Target SHA pinned; relation to v4plus/development | **GO with a caveat** (tree is NOT equal to v4plus/development; see 1) |
| 2 | Vercel preview READY for exact SHA | **GO** |
| 3 | Backend parentplus-dev reachable, migrations | **GO** (no V4+ candidate unapplied; legacy foundation files by design) |
| 4 | Flag and accounts | **GO for V4+ flag via per-coach seed; BLOCKED for lane accounts** (see 4) |
| 5 | Tooling and hosted suites | **GO** for local; **hosted-headless on target is FAIL (8 of 94)** |
| 6 | `npm run check` on target | **GO (PASS)** |

## 1. Target SHA and tree vs v4plus/development
- `git rev-parse HEAD` = full SHA above; contained only in `origin/MM/development`.
- `git diff --stat origin/v4plus/development`: 66 files changed (297 insertions, 540 deletions). `git rev-list --left-right --count HEAD...origin/v4plus/development` = 4 / 23: target has 4 commits not in v4plus (merge commits of #516/#558/#572/#576), v4plus/development (head `37ce9a34`) has 23 newer commits not yet in MM/development. 24 of the differing files are under `src/`/`supabase/` (e.g. `src/space/mount/BatchTemplateTools.tsx`, `src/ui/menuRows.ts`); also docs, `e2e/acceptance/login-*`, `provider-listing-publish.spec.ts`, `tests/v4plus/*`.
- Consequence: the target is V4+ "through #575", not the newest V4+ build. Findings on this SHA may already be fixed on v4plus/development; retests must be pinned to the SHA that carries the fix. Status: GO for this SHA (it is what the Vercel branch alias serves); record the gap in every lane header.

## 2. Vercel preview (MCP `list_deployments`, project prj_tsZh07nxIY6ndn6Enes99YS21dGw, team team_yXoRSptkqdzudrEdDaeROE8F, filter sha)
- Deployment id `dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ`; URL `https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app`; state **READY**; githubCommitRef `MM/development`; githubCommitSha `2182887143fd5542d46e2b007b7467a763a48b17` (MATCH); target null (preview, not production).
- GitHub commit status context `Vercel` = success (target_url the Vercel inspector for the same deployment id). Check-runs on the SHA: foundation, workspace-concurrency, auth-proof, hosted-auth, browserless-report, ensure, Mirror: success; hosted-write-journeys: skipped; **hosted-headless: failure**.
- Branch alias used by CI (hard-coded in qa-hosted-headless.yml): `parent-plus-varcel-git-mm-development-appsworld2027.vercel.app`. Use the immutable URL above for lanes.
- Reachability from this sandbox: `curl -sI` immutable URL = HTTP **200**.

## 3. Backend parentplus-dev
- `config/public-client.json` supabaseUrl host `zcgcnycnanqkbdlwojln` = project name `parentplus-dev` (Supabase MCP `get_project`: ACTIVE_HEALTHY, ap-southeast-2, Postgres 17). Matches docs and `QA_EXPECTED_DEV_PROJECT` in the workflow. GO.
- `list_migrations`: 130 hosted migrations; last = `20261216090207 202612160400_coach_reminder_push`. All V4+ candidates are applied (names differ from files, e.g. `v4plus_product_events`=202612151960, `v4plus_overview_summary`=202612151970, `v4plus_faq_by_ref`=202612151910, `v4plus_record_page_event_by_ref`=202612151911; also coach_persona, saved_items, session_plans, growth_scenarios, unicode_name_data 01-10, coach_page_snapshot a-c, shared_page_batch_labels, count_claims, coach_page_v2 a-c, persona_own_name/name_check/language/teaching_fields, coach_faq, page_daily_stats, pack_codes_skating_martial_arts, photo_guard, ensure_coach_page_draft, coach_reminder_push). `docs/engineering/DATABASE_CHANGES.md` rows 16 Dec say APPLIED (P167, P194) and agree.
- Candidates (135 files) NOT in the hosted list: `202611170015..0021` workspace foundation/authorization/roster/staff/attendance/feedback/learning_context, `workspace_account_eligibility.sql`, `parent_attendance_api.sql`, `parent_attendance_projection.sql` (DATABASE_CHANGES.md line 70 and candidates/README.md: isolated multi-workspace prototypes, "do not run on a live project"; NOT part of V4/V4+). `202611290060/61_page_text_screening` are hosted as `coach_page_text_screening(_2)`. Blocks no V4+ test.
- Caveat: Edge Function `coach_reminder_push` deploy and URL storage was recorded by P194; push delivery itself stays founder-owned NOT RUN (real device push).
- The 0400 note in DATABASE_CHANGES (line 339 says "stays NOT applied until #569 merged") is superseded by line 341 (applied). Doc line 339 is stale text; low-priority doc defect for Triage.

## 4. Flag and accounts
- `src/space/flag.ts`: `personalisedSpaceEnabled({env,prefs})`: env `EXPO_PUBLIC_PERSONALISED_SPACE` "on"/"off" (build-time, wins) else per-coach `coach_persona.prefs.space === true` else off (fail closed). Seed sets `prefs.space=true` directly in SQL for the 7 founder accounts only (app `coach_persona_save` deliberately refuses that key); marker `prefs.seededSpace`. Flag-off V4 behaviour = any other coach account.
- Founder seed accounts (`testing/v4plus/seed/README.md`, `founder-accounts.sql`; passwords not recorded here):
  - test_ankit_drawing_1@test.com: Drawing + Maths + English, independent home studio, ~10 weeks (established), fees paid/overdue/open.
  - test_ankit_gymnastic@test.com: Gymnastics, society open floor (no equipment safety lane), ~5 weeks, latest class unmarked (attendance prompt).
  - test_ankit_skates@test.com: Skating on general pack, academy owner, 10 days old (new-coach Today).
  - test_ankit_music@test.com: Music, home tutor travelling, returning after 20 days ("Welcome back").
  - test_ankit_dance@test.com: Dance + Yoga second subject, established, notes per child.
  - test_ankit_phonetics@test.com: Phonetics, home tutor, ages 4-7 (youngest-class age checks).
  - test_ankit_karate@test.com: Karate on general pack, academy owner, dojo + society classes, latest class unmarked (martial-arts safety).
- Whether the seed was actually run on dev, and each account's password, is NOT verified here (no write/SQL read of auth.users performed; Supabase MCP `execute_sql` deliberately not used). Status: NOT RUN (founder/P125 to confirm); Triage should treat the seed as present only after a sign-in probe.
- QA lane account policy (`testing/QA_SESSION_STATE.md`): lanes use run-scoped fictional accounts created by the write-journeys workflow (`qa-hosted-write-journeys.yml`), no stored passwords; probe-account passwords once visible in `scripts/login.mjs` were rotated by Q18. Write workflow requires an immutable hostname bound to the deployment and a fresh request file; on this SHA `hosted-write-journeys` was **skipped**, so no run-scoped accounts exist for this SHA. Authenticated Coach/Parent journeys are BLOCKED until a write-journeys request for `2182887143` is approved by P125/Q18. Earlier headless runs recorded missing-account preconditions for signed-in specs.

## 5. Tooling
- node v22.23.5, npm 10.9.9, `@playwright/test` 1.63.0; Chromium prebuilt at `/opt/pw-browsers/chromium-1243` (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`), `/usr/bin/google-chrome` present; set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if the config needs an explicit path (playwright.config.ts line 20).
- Sandbox reaches the preview (200). Supabase REST reachability from the sandbox was not probed directly (MCP reads worked); earlier QA notes (6 Dec) recorded cloud 403 to dev, so a lane must probe first.
- Workflows (names): ai-agents, ai-org-adapter, ai-org-connectivity, android-preview, branch-policy, checks, contract-lock, local-service-tests, mirror, protected-paths, qa-dev-auth-proof, qa-dev-recovery-47142522956, qa-hosted-headless, qa-hosted-write-journeys, qa-lab, v4plus-e2e, vercel-preview-ensure.
- Latest on target SHA 2182887143: `qa-hosted-headless` (run 49788076274, 16 Dec 11:40Z) **failure**: job step "Preserve browser assertion result" failed after "Run real hosted browser interactions" success; log: 86 passed, 8 failed. Visible failures: QA-DEF-504 label-content-name-mismatch (q11), QA-DEF-2205 Staff role radios aria-checked (q22), QA-DEF-1101 main JS bundle >1 MB single script (q29), coach-v3-schedule-post-Q7-010 reminder fits mobile Schedule viewport (q30); 4 more in the same run not extracted. The same workflow also failed on `cc982720` and `3923d351` (earlier MM/development tips): a standing red, pre-existing defects, not new on this tip. `v4plus-e2e` has no run on this SHA (it runs on v4plus branches); latest on `v4plus/development` `37ce9a34` = success (14:02Z), `v4plus/lane-audit` fc679fa5 success.
- `qa-hosted-headless` asserts QA_TARGET_REF=MM/development and the branch-alias hostname, so lanes on other hostnames cannot reuse it.

## 6. `npm run check` once on target (npm ci run first; node_modules was missing)
Result **PASS** (exit through all stages, output in scratchpad `check.log`):
- typecheck (`tsc --noEmit`) clean.
- unit vitest: 507 files passed; 5654 tests passed + 2 expected-fail (5656).
- component vitest: 248 files passed; 1817 tests passed.
- check:docs: 656 markdown files, 1059 relative links, 0 problems.
- check:v4plus-register: 173 rows; Done 167, Partial 6, To do 0, Later 0 (W2 Partial 2, W3 Partial 2, W5 Partial 2); "every Done row has real code and tests".
- Other stages (features/baseline/prototype) reported no failure in the log tail. Time about 8 minutes.
- Note: the register claims 167 Done; the Partial 6 rows are carry-over work for W1+ lanes.

## Handoff to Test Architect and lanes
Gate for W1: (a) decide whether to retarget to v4plus/development head `37ce9a34` or accept `2182887143` (23 newer V4+ commits not in MM); (b) approve a fresh write-journeys request for the chosen SHA so run-scoped accounts exist; (c) confirm the 7 seed accounts by a sign-in probe; (d) triage the 8 standing hosted-headless failures into DEFECTS.csv rather than re-reporting them per lane.
