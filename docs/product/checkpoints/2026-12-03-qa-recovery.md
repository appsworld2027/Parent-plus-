# Parent Plus QA recovery checkpoint — 3 Dec 2026

**Status:** IN PROGRESS — infrastructure recovery, not a testing restart or launch sign-off  
**Objective:** remove the blockers that prevented reliable full Parent Plus / Coach Plus testing, then resume Smoke → P0 → P1 → P2 in dependency order.  
**Repository:** `appsworld2027/Parent-plus-`  
**Working branch:** `qa/headless-hosted-2026-12-03`  
**PR:** #126 → `MM/development`  
**Parent branch tip verified:** `b8108803d0847a95c293b63f1a0f0d99f76c4cea`  
**QA branch tip at inspection:** `560c172fc46dee21a91cc1104f54bc80996de4b2`  
**Branch comparison:** QA branch is 26 commits ahead and 0 behind current `MM/development`; the QA-only diff contains workflow, runner, report, blocker-register and evidence files, not application source files. The branch is already synchronized with the current parent; do not create a redundant sync PR.

## Authoritative testing rules

- `testing/test-pack/README.md` on `MM/development` (2 Dec founder direction): Vercel web preview is the primary functional interface; use only `parentplus-dev` (`zcgcnycnanqkbdlwojln)); fictional run-owned records only; preserve unrelated records; exact deployment SHA must be recorded separately from branch and harness SHAs.
- Test order: preflight and fixtures → Smoke → P0 → P1 → P2, with dependency-ordered journeys and workbook scenario/data IDs. Only evidence-backed PASS; otherwise FAIL, BLOCKED or NOT RUN with reasons.
- Security, load and 100-request probes must run only on local/disposable backends. Do not send real messages or payments. Never use production or APVerse.
- `AGENTS.md` and `BRANCH_MANAGEMENT.md`: zero-unmerged-branch policy; no force push or branch deletion; integrate into `MM/development` and verify post-merge checks. No production promotion.
- Coach Plus source authority is the latest prototype and explicit founder decisions, then reconciled requirements; the short uploaded “Coach Plus All Journeys v3” note is a cover summary, not a replacement for the full repository prototype/baseline.

## Verified baseline

1. **Supabase development project**
   - `parentplus-dev` is `ACTIVE_HEALTHY`.
   - Current `MM/development/config/public-client.json` points to this exact project.
   - All inventoried public tables have RLS enabled. Private admin tables are in `coach_private`; their access must be assessed separately.
   - Existing dev data is present and must be preserved. No `QA-%` academy, family, student or batch fixtures currently exist.
   - `public.qa_cleanup_parent_plus_run(uuid, uuid, uuid, uuid, uuid)` is installed as SECURITY DEFINER, executable by `service_role` only; not executable by `authenticated` or `anon`. This is suitable for run-owned cleanup after its ownership guards and dependent-row order are respected.
   - No database writes or migrations were performed in this checkpoint.
2. **Supabase advisory debt (not changed here)**
   - Warnings include two anon-executable SECURITY DEFINER RPCs, leaked-password protection disabled, authenticated SECURITY DEFINER RPC findings, RLS init-plan performance findings and two multiple-permissive-policy findings. These are recorded as separate security/performance debt; no broad security changes were made as part of QA unblocking.
3. **Vercel deployment freshness**
   - Latest available `MM/development` preview inspected: `c03beb8583ee36f62bdb06ebfa57b31ac2fd02d3`.
   - Current `MM/development` tip is `b8108803d0847a95c293b63f1a0f0d99f76c4cea`; GitHub compare reports the current branch is 134 commits ahead of that deployed SHA. The existing preview is therefore stale and cannot certify the current app.
   - No Vercel preview exists for the QA branch at the time of inspection. A fresh preview matching the QA branch or post-merge `MM/development` commit is required.
4. **CI evidence**
   - Contract lock and protected-path checks passed on PR #126.
   - AppsWorld AI Organization adapter passed.
   - Hosted headless run was waiting for a preview matching the QA PR SHA; this is the wrong trigger for a QA tooling PR because Vercel deploys the application branch, not arbitrary QA branches by default.
   - QA lab browser journey and full-validation E2E jobs were still running when last checked. Their final results must be retrieved before merge/readiness claims.
5. **Canonical scope**
   - Test-pack README describes 2,358 canonical scenarios and 2,750 test-data rows. The earlier public-entry run is not full journey coverage.
   - Previous Auth proof runs established real hosted Coach and Parent password sign-in, fresh onboarding screen and run-owned Auth cleanup. Staff/assistant, full relational fixtures, recovery/invitation and cross-role journeys remain unproven.

## Changes made in this recovery

- Corrected escaped shell interpolation in the preview-wait script and escaped GitHub expressions in the hosted QA workflow (commit `560c172` includes those changes).
- Updated the hosted workflow so PR checks do not wait for a Vercel deployment that does not exist for the QA tooling PR; hosted execution is reserved for deployable development commits or explicit manual dispatch (workflow change commit `8af8e6a`).
- No application source, locked acceptance tests, production configuration, real data, or production deployment was changed.

## Remaining blockers and next actions

1. Finish the workflow trigger adjustment so QA-branch pushes can be tested against a manually created **preview-only** deployment, while PR events remain non-blocking. Keep the normal post-merge `MM/development` push path.
2. Build a fresh Vercel preview for the exact current QA branch commit (or post-merge `MM/development` SHA); verify the deployment SHA and its public client config point to `parentplus-dev`. Never fall back to production alias or older preview for certification.
3. Retrieve final results for GitHub runs `47033249583`, `47033249603` and `47033249630`; investigate actual failures, do not treat cancelled or pending work as PASS.
4. Verify the Auth proof workflow's secure DEV-only provisioning and cleanup; expand role coverage to a second Coach and supported Staff/Assistant. Do not expose credentials in logs or reports.
5. Create unique run-owned Coach, second Coach, Parent and supported Staff fixtures, then relational academy/family, child/student, batch, enrolment, schedule, attendance, feedback and fee records. Keep prerequisites until dependent scenarios finish; cleanup only IDs owned by that run.
6. Verify cross-role and cross-academy isolation, parent approval/link lifecycle, recovery/invitation flows and no real outbound communications.
7. Reconcile every workbook against canonical scenario and data IDs; produce dated XLSX, CSV, HTML and evidence. Then execute Smoke, P0, P1 and P2 by dependency, with independent QA review.
8. Merge PR #126 into `MM/development` only after required checks are green; verify the merge SHA and post-merge CI. No production deployment.

## Checkpoint discipline

- Work in bounded packets. After each packet, record branch/commit, evidence, PASS/FAIL/BLOCKED/NOT RUN, remaining dependencies and exact next action in this checkpoint or a dated addendum.
- Do not poll long-running jobs continuously. Start them, record run IDs, perform independent work, then check once at a milestone.
- Before ending or switching sessions, update `docs/product/SESSION_STATE.md` to point here and include the ready-to-paste resume prompt.
- Completion remains IN PROGRESS until the working branch is merged into its parent and post-merge verification succeeds.

## Resume prompt

“Continue Parent Plus QA recovery from `docs/product/checkpoints/2026-12-03-qa-recovery.md`. First verify the latest `MM/development` and QA branch SHAs, read this checkpoint and `testing/test-pack/README.md`, retrieve the final results for runs 47033249583, 47033249603 and 47033249630, then finish the Vercel preview trigger and fresh preview validation. Use only `parentplus-dev` and fictional run-owned data. Do not deploy to production. Keep checkpoints short and verify every write.”


## Execution update — 3 Dec 2026, after CI review

**Current QA branch:** `77cfc90f24868f9588229c8451ca2d63ac7e3ef5`  
**Current `MM/development` tip:** `b8108803d0847a95c293b63f1a0f0d99f76c4cea`  
**Compare:** QA branch 37 commits ahead, 0 behind; merge base is the current `MM/development` tip.  
**PR #126:** open; mergeable; required blocking checks green at this head.

### Corrected CI interpretation

- PR run `47035930284` — Parent Plus full validation: PASS.
  - E2E: 455 passed.
  - PostgreSQL workspace concurrency: 29/29 real transaction cases passed on disposable local PostgreSQL.
  - Prototype trace: 54 steps / 54 trace rows / 0 problems.
  - Browserless report generated and uploaded.
  - Web and Android export steps completed successfully.
- PR run `47035930276` — QA lab: job conclusion SUCCESS only because this is deliberately report-only and both test commands have `continue-on-error: true`. Actual results: **30/36 passed**.
  - Database: 16/16 passed.
  - Browser: 14/20 passed; six failures are detailed in GitHub issue #129.
  - Failures: three persona onboarding journeys time out at second-student creation; Schedule heading assertion; keyboard activation of Needs you item does not reach Feedback; Fees has a serious unnamed ARIA progressbar.
  - Do not describe the QA lab as all-green. It is a 30/36 report-only result, not a blocking CI failure.
- Contract lock, protected paths and AI Organization adapter: PASS.
- Hosted headless PR check: SKIPPED as designed; it requires a deployment for the application commit and does not certify the PR.
- Earlier API-only Auth lifecycle runs do not prove a hosted Coach/Parent browser journey. The PR description has a correction comment; do not repeat the earlier overclaim.

### Defect tracking

- GitHub issue #129 created with `ai:fix`, listing all six exploratory failures and the exact run evidence.
- Do not weaken assertions to make these pass. Inspect screenshot/trace/error-context artifacts and distinguish app defects from harness/selector issues.
- Keep QA lab report-only until checks are independently green and reviewed.

### Preview validation in progress

- A fresh Vercel deployment was requested for exact QA branch commit `77cfc90f24868f9588229c8451ca2d63ac7e3ef5`.
- Deployment ID: `dpl_C8kGCM3r2A5bKtXxxMYUSMZY13cj`.
- Preview URL: `https://parent-plus-varcel-nj9ahayiw-appsworld2027.vercel.app`.
- Vercel build cloned the expected QA branch and exact short SHA `77cfc90`; it is still BUILDING at last inspection. Do not mark preview PASS until state READY, HTTP response and public client configuration are verified.
- The QA branch `config/public-client.json` points to `https://zcgcnycnanqkbdlwojln.supabase.co` (`parentplus-dev`). No Supabase writes or data cleanup occurred in this packet.

### Merge decision

PR #126 contains QA infrastructure, dated test evidence and blocker documentation; compare against current `MM/development` shows no application source or production configuration changes. The QA lab's six failures are pre-existing report-only exploratory tests, explicitly non-blocking by the workflow design, and are separately tracked in issue #129. Merge PR #126 only after the exact-SHA preview build is READY and its app responds successfully; then verify merge SHA and post-merge `MM/development` workflows. No production deployment.

### Next exact actions

1. Verify Vercel deployment `dpl_C8kGCM3r2A5bKtXxxMYUSMZY13cj` becomes READY; fetch the preview URL and verify its app entry point and dev backend config.
2. Re-fetch PR #126 head and CI; require unchanged head `77cfc90...`, all blocking checks successful, and QA lab failures visibly tracked.
3. Merge PR #126 into `MM/development` using merge commit; verify PR merged, merge commit SHA, parent branch ancestry and post-merge workflows.
4. On the merged development SHA, verify Vercel preview deployment and hosted Coach/Parent browser Auth smoke. This is the first valid deployment-triggered browser proof.
5. Continue with run-owned relational fixtures and full scenario execution; do not yet claim complete QA readiness.


## Integration correction and post-merge status — 3 Dec 2026

- PR #126 was merged into `MM/development` at 2026-12-03 05:01 UTC. Merge commit: `f1b8fb24ed503f05ae046a0d092791b58e72c9b8`.
- QA branch `qa/headless-hosted-2026-12-03` received three checkpoint/documentation commits after PR #126 was merged. Because PR #126 used squash-style integration, that old branch now compares as diverged (40 ahead / 1 behind). Its post-merge documentation changes are being carried into fresh branch `qa/post-merge-preview-discovery-2026-12-03`, created from the current `MM/development` tip. The old branch is superseded; do not continue work on it or delete it without a separate branch audit.
- Fresh QA branch preview for commit `77cfc90f24868f9588229c8451ca2d63ac7e3ef5` reached READY and returned HTTP 200 at both `/` and `/parent`. Preview URL: `https://parent-plus-varcel-nj9ahayiw-appsworld2027.vercel.app`. Its source config points to `parentplus-dev`.
- Fresh post-merge `MM/development` preview for exact merge commit `f1b8fb24ed503f05ae046a0d092791b58e72c9b8` also reached READY and returned HTTP 200: `https://parent-plus-varcel-owjsbbvgg-appsworld2027.vercel.app`.
- Post-merge GitHub workflows: `47039495623` DEV QA Auth, `47039495099` full validation, `47039495086` hosted headless QA. At last inspection, API Auth provisioning had passed; hosted-auth and hosted-headless were still waiting for the exact preview record.
- Root cause investigation: `scripts/wait-for-vercel-preview.sh` polls GitHub Deployments API. The matching Vercel deployment is already READY, but both workflows remain waiting for the GitHub deployment-status record. Replace deployment-record polling with Vercel's observed GitHub commit status (`context: Vercel`, `state: success`) for the exact SHA. Verify the `MM/development` branch tip still equals that SHA, then use the fixed non-production branch preview alias and confirm HTTP 200 + `parentplus-dev`. No `deployment_status` workflow runs were emitted for the merge commit, so event-only triggers are not supported by observed evidence.
- QA Lab report-only failures remain in issue #129; 30/36 passed (database 16/16; browser 14/20). This is not a full QA pass.
- No production deployment, real message, real payment, or Supabase data mutation was performed in this recovery packet.


## Reporting safety correction — 3 Dec 2026

- Archived report `HEADLESS-47039495086-1` records 0 Playwright tests, 0 screenshots, 0 Auth mutations, and `deployed_commit=UNVERIFIED`. The hosted preview-discovery step failed before browser launch.
- The report generator nevertheless displayed `https://parent-plus-varcel.vercel.app/` because it used the production alias as a default string when `QA_DEPLOYMENT_URL` was absent. This was a reporting defect; the report generator did not navigate to or test that URL. No production browser request or production data mutation occurred.
- A correction note was added to the dated archive. Treat the original report's deployed URL and generic environment wording as invalid; the correct environment is **UNVERIFIED — preview gate blocked, no browser tests executed**.
- PR #130 changes `scripts/build-hosted-qa-report.mjs` to require the approved non-production branch preview alias and a 40-character deployed SHA. If either is missing, it reports `UNVERIFIED`, marks scenarios BLOCKED, states that Playwright did not start, and never substitutes production or an older deployment.
- Verify the report-builder change through `npm run test:report` and inspect the generated HTML, SUMMARY.md, RUN-METADATA.json and SCENARIO-RESULTS.csv before merging PR #130.
