# Handoff for another AI tool: Parent Plus / Coach Plus (written 2 Dec 2026, early UTC)
Status: Saved and pushed to GitHub (branch ai/handoff-other-ai, merge into MM/development). Not yet Verified by a fresh reader. Written by Claude (controller). Tool-agnostic: every step uses git, gh, npm and the Supabase SQL console; nothing needs Claude-specific tools.

## 1. What this product is
Expo/React Native app "Coach Plus" (coach app) plus a Parent app, one repo, Supabase project `parentplus-dev` (ref in config/public-client.json; id zcgcnycnanqkbdlwojln; development only, fictional data only). Authority order: the approved prototype `docs/product/coach-plus/prototype/coach-plus-prototype.html` (V3) and explicit founder decisions, then requirements, then code/tests. Founders are non-technical: you decide routine engineering, record decisions, ask only for something only they can supply.

## 2. Read first (in order)
CLAUDE.md, AGENTS.md (PART 1 founder master instruction), BRANCH_MANAGEMENT.md, docs/product/SESSION_STATE.md (several updates stacked at the top, newest first; some from a parallel session), this file, docs/product/TECH_DEBT.md, docs/product/coach-plus/DECISIONS_LOG.md (K1-K5 decided), docs/product/coach-plus/ui-parity/GAPS.md and BUILD_LIST.md, docs/engineering/DATABASE_CHANGES.md, docs/product/checkpoints/2026-12-01-session11-handover.md (long history).

## 3. State at handoff
- `MM/development` = 852581d (verify: `git fetch origin '+refs/heads/*:refs/remotes/origin/*'`; the default fetch only updates main). No open PRs from this controller. `main` untouched (release needs the founder).
- MERGED this round (all independently reviewed): parent messages (#80), V3 nav/Today/inbox (#85), top bar + tiles (#90), safety indicator + card (#86), K5 card without tick (#103), teaching path + child names (#87), trials (#88), Fees V3 (#108), Students V3 (#107), Schedule/Post V3 (#109), Menu + toast (#112), Post/Fees contract (#111), plus doc/record PRs.
- `npm run check` passed on d2d8232 (147 unit files / 1637 tests, 42 component files / 400 tests). Full Playwright incl. e2e/acceptance last passed 453/456 (3 skipped, pre-existing test.fixme) on the PR #111 branch before merge.
- NOT MATCHED on look: no screen is marked MATCHED; no pixel diff has ever been run. Look stays PARTIAL everywhere.

## 4. Hosted database (parentplus-dev), applied with a checkpoint written BEFORE each change
202612010001 (support triage), 010002 (parent messages inbox), 010050 (teaching path read), 010061 (safety indicator + card), 010062 (card without tick), 010003 (trial guards), plus one DATA row: support operator ankit.mittal.mds02@gmail.com. All recorded in docs/engineering/DATABASE_CHANGES.md. NOT applied (debt DEBT-14): supabase/candidates/202612010071_fee_invoice_disputes.sql. Procedure for any change: read the candidate, pre-check hosted objects read-only, write docs/product/checkpoints/<date>-db-apply-<name>.md and push it, apply (Supabase SQL editor or MCP apply_migration), read back (SECURITY DEFINER, empty search_path, anon/public cannot execute, RLS), append results, add a row to DATABASE_CHANGES.md. Additive only; never destroy data; the ledger coach_private.schema_migrations is stale since 17 Nov (not authoritative).

## 5. Rules that bite
- Zero Unmerged Branch Policy: record parent, purpose, start SHA; merge INTO the parent through a PR; register every branch; never delete branches, never force-push, no release to main.
- Test first (show failing then passing), mutation-check key tests, an agent that did not build a PR reviews it. Run `npm run check`; under load use `npx vitest run --maxWorkers=3` (vitest.config.mts already has long hook timeouts) and component tests with `-c vitest.component.config.mts`. Playwright: Chromium at /opt/pw-browsers (do not run playwright install); if port 18081 is busy use an untracked local config on another port; first test in a run can time out cold (use --timeout 120000).
- e2e/acceptance, .github/**, .ai-org/**, CODEOWNERS change only via a human-requested PR. The founder authorised (2 Dec) changing the contract per V3: only navigation/locator/wording steps V3 requires, list every changed line in docs/product/<slug>/CONTRACT_CHANGE.md, never weaken an assertion, no test.skip/only/fixme. contract-lock will show red on such PRs: expected.
- Open PRs with REST (`gh api repos/appsworld2027/Parent-plus-/pulls -X POST ...`; GraphQL porcelain is blocked). Merge with `gh api -X PUT .../pulls/N/merge -f merge_method=merge` after checks. Re-run a failed job at most once (`.../actions/runs/ID/rerun-failed-jobs`).
- Every feature: docs/product/<slug>/SCENARIOS.csv, `python3 scripts/scenario-workbook.py <slug>`, a FOUNDER_TEST_SCRIPT.md row with sample data and an empty/failure case. Founder test rows are numbered; take the next free (latest used: 150).
- No secrets in the repo, no real child data, no new paid service. Never fabricate token/usage numbers; unknown stays Unknown.

## 6. Vercel (IMPORTANT)
Free plan hit 100 deployments/day. On the founder's instruction (1 Dec ~18:55 UTC) preview deployments were DISABLED on project parent-plus-varcel (prj_tsZh07nxIY6ndn6Enes99YS21dGw, team_yXoRSptkqdzudrEdDaeROE8F): previewDeploymentsDisabled=true. Production and domains untouched. RE-ENABLE (set previewDeploymentsDisabled=false) at or after ~19:00 UTC on 2 Dec 2026 or when the founder says. Until then there is no preview URL for new branches, so founder preview walks (FOUNDER_TEST_SCRIPT rows) cannot run. Do not deploy.

## 7. Founder decisions on record
K1-K5 decided 1 Dec in DECISIONS_LOG (V3 wins for listing fields/Sport, Needs-you wording, overdue fees; K4 coach or teaching Owner may correct attendance; K5 no parent-agreement tick). Support operator = ankit.mittal.mds02@gmail.com only (spngmm@gmail.com skipped). Operator screen postponed (DEBT-11). Dispute migration parked (DEBT-14). Contract may follow V3. Role is hardcoded Owner in the app: a future Coach would lose Profile/Listing menu rows (open product question, not decided).

## 8. Remaining work (priority order)
1. Pixel diff per screen against V3 at 390x844, then mark Look MATCHED only with look+flow+behaviour evidence (BUILD_LIST item 40).
2. Pause/Resume enrolment (needs an additive DB state + roster/attendance/fees reads), Students item 18.
3. Fees: credit note and payment matching (need DB functions); dispute migration when the founder says (DEBT-14).
4. Today Attendance tile (currently 'Not available'); safety badge on the assistant attendance screen and Classes screen; parent unread badge and message alerts.
5. Provider listing fields per V3 (K1: remove 'Sport'; contract change in e2e/acceptance/provider-listing-publish* (14 tests) and provider-profile-verification*).
6. Operator review screen (DEBT-11), promise-wording screening of teaching-path stage text, a reader for coach-about-parent reports.
7. DEBT-16 UTC-date tests; DEBT-12/13 leftovers; reconcile coach_private.schema_migrations; G7 role editing; fee plan versions.
8. Verification not yet run: export:web, export:android, device, screen reader, hosted real-login tests, preview walk (blocked by the Vercel pause).

## 9. Exact next step
Verify this file against git; read the GAPS/BUILD_LIST; start item 1 (pixel diffs) or whichever item the founder names; keep PRs small, review independently, merge one at a time, update SESSION_STATE.md at each milestone.

## 10. Superseded handovers
Older handover files (2026-11-29 session6/7/p4/coach-plus, session8-close, session11, session12 handovers) are superseded by this one once it is verified: delete them then, but KEEP database-change records, decisions and evidence.
